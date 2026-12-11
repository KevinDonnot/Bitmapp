import * as twgl from "./libraries/twgl-full.module.js"

export default class EngineView {

    constructor(canvas, color_count, callback, sharedGl = null) {
        // ENGINEVIEW OWNS THE REAL CONTEXT BY DEFAULT. ENGINES SHOULD RECEIVE THIS.GL.
        const gl = sharedGl || canvas.getContext('webgl2', {
            alpha: false,
            antialias: true,
            depth: false,
            failIfMajorPerformanceCaveat: false,
            powerPreference: "default",
            premultipliedAlpha: false,
            stencil: false,
            desynchronized: false
        });

        if (!gl) {
            throw new Error("EngineView: unable to obtain a WebGL2 context.");
        }

        this.gl = gl;
        this.canvas = canvas;
        this.width = canvas.clientWidth;
        this.height = canvas.clientHeight;

        this.positions = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);

        this.mesh = {
            quad: twgl.createBufferInfoFromArrays(gl, {
                coord: { data: [0, 0, 1, 0, 0, 1, 1, 1], numComponents: 2 },
                position: { data: this.positions, numComponents: 2, drawType: gl.DYNAMIC_DRAW },
                indices: { numComponents: 3, data: [0, 1, 2, 1, 2, 3] },
            })
        }


        this.material = {};
        this.settings = {
            time: 0,
            view: 0,
            panzoom: 0,
            color_count: color_count,
            format: [0, 0],
            input_origin: [0, 0],
            output_zone: [0, 0, 0, 0],
            scale: 1.0,
            canvas_width: this.canvas.width,
            canvas_height: this.canvas.height,
            image_width: settings.global.definition_x * settings.global.view_scale[0],
            image_height: settings.global.definition_y * settings.global.view_scale[1],
            export_mode: 0,
            background_grey: 0.22
        };

        this.load_shaders({
            compositor: ["shaders/viewport_compositor.vert", "shaders/draw_compositor.frag"],
        }, callback);
    }

    dispose() {
        const gl = this.gl;
        for (const material of Object.values(this.material)) {
            if (material != undefined && material.program != undefined) {
                gl.deleteProgram(material.program);
            }
        }
        this.material = {};
        const quad = this.mesh.quad;
        if (quad != undefined) {
            for (const attrib of Object.values(quad.attribs)) {
                if (attrib.buffer != undefined) gl.deleteBuffer(attrib.buffer);
            }
            if (quad.indices != undefined && quad.indices != null) {
                gl.deleteBuffer(quad.indices);
            }
        }
        this.mesh = {};

        // DISABLE ALL VERTEX ATTRIB ARRAYS: ENABLED ATTRIBS FROM THE
        // COMPOSITOR PROGRAM (position + coord) WOULD OTHERWISE KEEP
        // REFERENCING THE DELETED BUFFERS ON THE SHARED CONTEXT.
        const maxAttribs = gl.getParameter(gl.MAX_VERTEX_ATTRIBS);
        for (let i = 0; i < maxAttribs; i++) {
            gl.disableVertexAttribArray(i);
        }
    }

    update(results, input_origin, output_zone, scale) {
        // SHADERS LOAD ASYNCHRONOUSLY: SKIP FRAMES UNTIL THE COMPOSITOR PROGRAM IS READY.
        if (this.material.compositor == undefined) {
            return;
        }
        twgl.resizeCanvasToDisplaySize(this.canvas);

        this.settings.input_origin = input_origin;
        this.settings.output_zone = output_zone;
        this.settings.scale = scale;

        let color_count = results.length;
        this.settings.color_count = results.length;

        const visible_channels = settings.global.visible_channels;
        const channel_mask = [0, 0, 0, 0];
        let visible_count = 0;
        for (let i = 0; i < color_count; i++) {
            const visible = !Array.isArray(visible_channels) || visible_channels.length === 0 ? true : visible_channels[i] !== false;
            if (visible) {
                visible_count++;
                channel_mask[i] = 1;
            }
        }
        this.settings.visible_count = visible_count;
        this.settings.channel_mask = channel_mask;

        const gl = this.gl;

        this.settings.image0 = null;
        this.settings.image1 = null;
        this.settings.image2 = null;
        this.settings.image3 = null;
        if (color_count == 1) {
            this.settings.image0 = results[0];
        } else if (color_count == 3) {
            this.settings.image0 = results[0];
            this.settings.image1 = results[1];
            this.settings.image2 = results[2];
       } else if (color_count == 4) {
            this.settings.image0 = results[0];
            this.settings.image1 = results[1];
            this.settings.image2 = results[2];
            this.settings.image3 = results[3];
       }

        this.settings.input_origin = input_origin;
        this.settings.scale = scale;
        this.draw(this.material.compositor, this.mesh.quad);
    }

    draw(material, mesh) {
        const gl = this.gl;
        // ENGINES RENDER INTO OFFSCREEN FRAMEBUFFERS ON THIS SAME CONTEXT.
        // EXPLICITLY RESTORE THE DEFAULT FRAMEBUFFER BEFORE COMPOSITING TO THE CANVAS.
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.disable(gl.DEPTH_TEST);
        gl.disable(gl.BLEND);
        gl.clearColor(0, 0, 0, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.viewport(0, 0, this.canvas.clientWidth, this.canvas.clientHeight);
        gl.useProgram(material.program);
        twgl.setAttribInfoBufferFromArray(gl, mesh.attribs.position, this.positions);
        twgl.setBuffersAndAttributes(gl, material, mesh);
        twgl.setUniforms(material, this.settings);
        twgl.drawBufferInfo(gl, mesh);
    }


    async load_shaders(shaders, callback) {
        let loaded = {};
        let helper_functions = "";

        // LOAD HELPER FUNCTION
        await fetch(asset_url("shaders/_common_helpers.frag"))
            .then(x => x.text())
            .then(x => helper_functions = x);


        // LOAD SHADERS
        for (const [key, item] of Object.entries(shaders)) {


            if (item instanceof Function) {
                continue;
            }
            for (let i = 0; i < item.length; ++i) {
                const path = item[i];
                if (loaded[path] == undefined) {
                    await fetch(asset_url(path))
                        .then(x => x.text())
                        .then(x => loaded[path] = x);
                }
            }

            // REPLACE HELPER FUNCTION IN SHADER
            loaded[item[1]] = loaded[item[1]].replace("/* {{ HELPER FUNCTIONS }} */", helper_functions);
            loaded[item[0]] = loaded[item[0]].replace("/* {{ HELPER FUNCTIONS }} */", helper_functions);
            // LOAD PROGRAM
            this.material[key] = twgl.createProgramInfo(this.gl, [loaded[item[0]], loaded[item[1]]]);
        }


        if (callback != undefined && callback != null) {
            callback();
        }

        this.loaded = true;
    }
}

// FROM MODULE TO VANILLA
window.EngineView = EngineView;