import * as twgl from "./libraries/twgl-full.module.js"

export default class EngineView {

    constructor(canvas, color_count, callback, sharedGl = null) {
        // EngineView owns the real context by default. Engines should receive this.gl.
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

    update(results, input_origin, output_zone, scale) {
        twgl.resizeCanvasToDisplaySize(this.canvas);

        this.settings.input_origin = input_origin;
        this.settings.output_zone = output_zone;
        this.settings.scale = scale;

        let color_count = results.length;
        this.settings.color_count = results.length;

        const gl = this.gl;
        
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
        // Engines render into offscreen framebuffers on this same context.
        // Explicitly restore the default framebuffer before compositing to the canvas.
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
        await fetch("shaders/_process_uv.frag")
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
                    await fetch(path)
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

// from module to vanilla
window.EngineView = EngineView;