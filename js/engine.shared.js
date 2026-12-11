import * as twgl from "./libraries/twgl-full.module.js";

export default class Engine {
	constructor(canvas, color_id, color_count, callback, sharedGl = null) {
		// ALL ENGINE INSTANCES MUST USE THE SAME REAL WEBGL2 CONTEXT AS ENGINEVIEW.
		// PASS ENGINEVIEW.GL AS SHAREDDL; THIS CANVAS IS RETAINED FOR DIMENSIONS ONLY.
		const gl = sharedGl;
		// NEVER CREATE A SEPARATE CONTEXT ON A PER-COLOR CANVAS.

		if (!gl) {
			throw new Error("Engine: unable to obtain a WebGL2 context. Create EngineView first and pass engineView.gl as the fifth argument.");
		}

		gl.getExtension("OES_texture_float");
		gl.getExtension("EXT_color_buffer_float");
		gl.getExtension("EXT_shader_texture_lod");
		gl.getExtension("OES_texture_float_linear");
		gl.getExtension("OES_element_index_uint");

		this.gl = gl;
		this.canvas = canvas;

		this.mesh = {
			quad: twgl.createBufferInfoFromArrays(gl, {
				position: [-1, -1, 0, 1, -1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1, 1, 0],
			}),
		};

		this.screen = {};
		this.media = {};
		this.material = {};
		this.loaded = false;
		this.should_update = false;

		this.settings = {
			time: 0,
			tick: 0,
			output_format: [0, 0],
			color_id: color_id,
			color_count: color_count,
			format: [0, 0],
			input_origin: [0, 0],
			output_zone: [0, 0, 0, 0],
			scale: 1.0,
			canvas_width: this.canvas.width,
			canvas_height: this.canvas.height,
			source_width: settings.image.source_width,
			source_height: settings.image.source_height,
			image_width: settings.global.definition_x * settings.global.view_scale[0],
			image_height: settings.global.definition_y * settings.global.view_scale[1],
			export_mode: 0,
			adjust_angle: 0,

			dot_compensation_curve: null,
			dot_compensation_multiplier: 1,
			dot_compensation_base_ruling: 175,

			motifs: [
				0, 8, 9, 11, 13, 15, 30, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1,
				-1, -1, -1, -1, -1, -1, -1, -1, -1,
			],
			/*active_motifs: 7-*/
		};

		//console.log(this.settings)

		this.attachments_int = [
			{
				internalFormat: gl.R8,
				format: gl.RED,
				type: gl.UNSIGNED_BYTE,
				minMag: gl.NEAREST,
				wrap: gl.CLAMP_TO_EDGE,
			},
		];

		this.attachments_float = [
			{
				internalFormat: gl.R32F,
				format: gl.RED,
				type: gl.FLOAT,
				minMag: gl.LINEAR,
				wrap: gl.CLAMP_TO_EDGE,
			},
		];

		this.attachments_float_nearest = [
			{
				internalFormat: gl.R32F,
				format: gl.RED,
				type: gl.FLOAT,
				minMag: gl.NEAREST,
				wrap: gl.CLAMP_TO_EDGE,
			},
		];

		this.attachments_rgba = [
			{
				internalFormat: gl.RGBA32F,
				format: gl.RGBA,
				type: gl.FLOAT,
				minMag: gl.LINEAR,
				wrap: gl.CLAMP_TO_EDGE,
			},
		];

		this.attachments_rg = [
			{
				internalFormat: gl.RG16F,
				format: gl.RG,
				type: gl.HALF_FLOAT,
				minMag: gl.NEAREST,
				wrap: gl.CLAMP_TO_EDGE,
			},
		];

		this.view_frames = {

			external_fb: twgl.createFramebufferInfo(gl, this.attachments_float_nearest, this.canvas.width, this.canvas.height),
			lut: twgl.createFramebufferInfo(gl, this.attachments_float, this.settings.source_width, this.settings.source_height),
			screen: twgl.createFramebufferInfo(gl, this.attachments_float, this.canvas.width, this.canvas.height),
			export: twgl.createFramebufferInfo(gl, this.attachments_float_nearest, this.canvas.width, this.canvas.height),
			framebuffer_upscale_view: twgl.createFramebufferInfo(
				gl,
				this.attachments_float,
				this.canvas.width,
				this.canvas.height,
			),
		};

		this.render_frames = {
			external_fb: twgl.createFramebufferInfo(gl, this.attachments_float, this.canvas.width, this.canvas.height),
			lut: twgl.createFramebufferInfo(gl, this.attachments_float, this.settings.source_width, this.settings.source_height),
			screen: twgl.createFramebufferInfo(gl, this.attachments_float, this.canvas.width, this.canvas.height),
			export: twgl.createFramebufferInfo(gl, this.attachments_int, this.canvas.width, this.canvas.height),
			framebuffer_upscale_view: twgl.createFramebufferInfo(
				gl,
				this.attachments_float,
				this.canvas.width,
				this.canvas.height,
			),
		};

		this.framebuffer = {};

		this.state = {
			lut: false,
			screen: false,
		};

		this.limit = {
			 texture_size: gl.getParameter(gl.MAX_TEXTURE_SIZE),
			//texture_size: 8192,
		};
		this.settings.texture_size = this.limit.texture_size;

		this.tick = 0;

		this.load_shaders(
			{
				blit: ["shaders/rect.vert", "shaders/blit.frag"],
				blit_rgba: ["shaders/rect.vert", "shaders/blit_rgba.frag"],
				lut: ["shaders/rect.vert", "shaders/lut.frag"],
				framebuffer_upscale_bicubic: ["shaders/rect.vert", "shaders/framebuffer_upscale_bicubic.frag"],
				framebuffer_upscale_nearest: ["shaders/rect.vert", "shaders/framebuffer_upscale_nearest.frag"],
			},
			callback,
		);

		this.result;
		this.ready = true;
	}

	update_engine(type, input_origin, output_zone, scale, export_mode, callback) {
		if (!this.loaded) return;


		this.settings.input_origin = input_origin;
		this.settings.output_zone = output_zone;
		this.settings.scale = scale;
		this.settings.export_mode = export_mode;

		//////////////////////////
		// SELECT CORRECT SET OF FRAMEBUFFER IF RENDER OR VIEW
		let frames;
		if (type == "RENDER") {
			frames = this.render_frames;
		} else {
			frames = this.view_frames;
		}

		if (this.screen.has_custom_pipeline) {
			this.pipeline_step("LUT", this.media.image, frames.lut, this.material.lut);
			this.screen.update(this, frames, (result) => {
				//console.log("ok")
				this.pipeline_step("EXPORT", result, frames.export, this.material.blit);
				this.result = frames.export.attachments[0];
				callback();
			});
		} else if (!this.screen.has_framebuffer) {
			/////////////////////////
			//  STANDARD PIPELINE
			this.pipeline_step("LUT", this.media.image, frames.lut, this.material.lut);
			

			this.pipeline_step("SCREEN", frames.lut.attachments[0], frames.screen, this.material.screen);
			this.pipeline_step("EXPORT", frames.screen.attachments[0], frames.export, this.material.blit);
			this.result = frames.export.attachments[0];
			callback();
			/////////////////////////
		} else {
			/////////////////////////
			// EXTERNAL FRAMEBUFFER PIPELINE FOR SPECIAL CASES
			// SHOULD_UPDATE = SCREEN THAT EVOLVES OVER TIME
			///////////////////////////////
			// FB DISPLAY STEP

			const fb_post_upscale = () => {
				// IF RENDER, GET VIEW FRAMEBUFFER DATA TO UPSCALE
				if (type == "RENDER") {
					this.pipeline_step(
						"EXPORT",
						this.view_frames.external_fb.attachments[0],
						frames.export,
						this.material.blit,
					);
				} else {
					this.pipeline_step(
						"EXPORT",
						frames.external_fb.attachments[0],
						frames.export,
						this.material.blit,
					);
				}

				//console.log("ok")
				// PICK UPSCALE ALGORITHM
				if (this.screen.framebuffer_upscale == "nearest") {
					this.pipeline_step(
						"UPSCALE",
						frames.export.attachments[0],
						frames.framebuffer_upscale_view,
						this.material.framebuffer_upscale_nearest,
					);
				} else {
					this.pipeline_step(
						"UPSCALE",
						frames.export.attachments[0],
						frames.framebuffer_upscale_view,
						this.material.framebuffer_upscale_bicubic,
					);
				}
				// RETURN
				this.result = frames.framebuffer_upscale_view.attachments[0];
				callback();
			};

			if (this.should_update) {
				this.pipeline_step("LUT", this.media.image, frames.lut, this.material.lut);
				this.screen.update(this, () => {
					fb_post_upscale();
				});
			} else {
				fb_post_upscale();
			}
		}
	}

	//////////////////////////////////////////////////////////////////////////////
	//////// PIPELINE STEP
	///////////////////////////////////////

	pipeline_step(type, input, output, shader) {
		this.settings.image = input;
		this.draw(shader, this.mesh.quad, output.framebuffer, [0, 0, output.width, output.height]);
	}

	///////////////////////////////////////
	// GENERIC DRAW
	draw(material, mesh, buffer, rect) {
		const gl = this.gl;
		gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
		gl.viewport(rect[0], rect[1], rect[2], rect[3]);
		gl.useProgram(material.program);
		gl.clearColor(1, 1, 1, 1);
		gl.disable(gl.BLEND);
		gl.enable(gl.DEPTH_TEST);
		gl.clear(gl.COLOR_BUFFER_BIT);
		twgl.setBuffersAndAttributes(gl, material, mesh);
		twgl.setUniforms(material, this.settings);
		twgl.drawBufferInfo(gl, mesh);
	}

	draw_point(material, mesh, buffer, rect) {
		const gl = this.gl;
		gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
		gl.viewport(rect[0], rect[1], rect[2], rect[3]);
		gl.useProgram(material.program);
		gl.clearColor(1, 1, 1, 1);
		gl.disable(gl.BLEND);
		gl.enable(gl.DEPTH_TEST);
		gl.clear(gl.COLOR_BUFFER_BIT);
		twgl.setBuffersAndAttributes(gl, material, mesh);
		twgl.setUniforms(material, this.settings);
		twgl.drawBufferInfo(gl, mesh, gl.POINTS);
	}

	draw_point_array(material, mesh, buffer, rect, count) {
		const gl = this.gl;
		gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
		gl.viewport(rect[0], rect[1], rect[2], rect[3]);
		gl.useProgram(material.program);
		gl.clearColor(1, 1, 1, 1);
		gl.disable(gl.BLEND);
		gl.enable(gl.DEPTH_TEST);
		gl.clear(gl.COLOR_BUFFER_BIT);
		twgl.setBuffersAndAttributes(gl, material, mesh);
		twgl.setUniforms(material, this.settings);
		twgl.drawBufferInfo(gl, mesh, gl.POINTS, count);
	}

	//////////////////////////////////////////////////////////////////////////////
	//////////////////////////////////////////////////////////////////////////////

	async load_shaders(shaders, callback) {
		let loaded = {};
		let helper_functions = "";

		// LOAD HELPER FUNCTION
		await fetch(asset_url("shaders/_common_helpers.frag"))
			.then((x) => x.text())
			.then((x) => (helper_functions = x));

		// LOAD SHADERS
		for (const [key, item] of Object.entries(shaders)) {
			if (item instanceof Function) {
				continue;
			}
			for (let i = 0; i < item.length; ++i) {
				const path = item[i];
				if (loaded[path] == undefined) {
					//console.log("loading", path)
					await fetch(asset_url(path))
						//.then((path) => console.log("loaded", path))
						.then((x) => x.text())
						.then((x) => (loaded[path] = x));
				}
			}

			// REPLACE HELPER FUNCTION IN SHADER
			loaded[item[1]] = loaded[item[1]].replace("/* {{ HELPER FUNCTIONS }} */", helper_functions);
			loaded[item[0]] = loaded[item[0]].replace("/* {{ HELPER FUNCTIONS }} */", helper_functions);
			// LOAD PROGRAM
			this.delete_program_info(this.material[key]);
			this.material[key] = twgl.createProgramInfo(this.gl, [loaded[item[0]], loaded[item[1]]]);
		}

		if (callback != undefined && callback != null) {
			callback();
		}

		this.loaded = true;
	}

	load_source_image(source, width, height, callback) {
		const gl = this.gl;
		let data = new Uint8Array(source.buffer);
		this.delete_texture(this.media.image);
		this.media.image = twgl.createTexture(gl, {
			src: data,
			flipY: true,
			wrap: gl.MIRRORED_REPEAT,
			/*
			minMag: gl.LINEAR,
			*/
			min: gl.LINEAR_MIPMAP_LINEAR,
			mag: gl.LINEAR,
			format: gl.RED,
			internalFormat: gl.R8,
			unpackAlignment: 1,
			width: width,
			height: height
		});

		gl.bindTexture(gl.TEXTURE_2D, this.media.image);
		gl.generateMipmap(gl.TEXTURE_2D);
		gl.bindTexture(gl.TEXTURE_2D, null);


		
		this.state.lut = false;
		this.state.screen = false;
		this.tick = 0;
		this.settings.image = this.media.image;


		callback();
	}

	load_images(sources, callback) {
		const gl = this.gl;
		let loaded_images = 0;

		for (const [key, source] of Object.entries(sources)) {
			//console.log(source);


			let map_minMag = gl.NEAREST;
			if (source[1] == "linear") {
				map_minMag = gl.LINEAR;
			}

			this.delete_texture(this.media[key]);
			this.media[key] = twgl.createTexture(
				gl, {
					src: source[0],
					flipY: true,
					wrap: gl.REPEAT,
					minMag: map_minMag,
				}, () => {
					loaded_images++;
					// CHECK IF ALL MAPS ARE LOADED
					if (loaded_images == Object.entries(sources).length) {
						this.state.lut = false;
						this.state.screen = false;
						this.tick = 0;
						callback();
					}
					
				},
			);

			this.settings[key] = this.media[key];
		}


	}

	get_result() {
		return this.result;
	}

	// FOR TIFF EXPORT
	get_result_as_array(fullimage_width, export_with, export_height, offset_x, offset_y, adjust_angle, callback) {
		const gl = this.gl;
		// SAVE ORIGINAL CANVAS SIZE
		const original_canvas_w = this.settings.canvas_width;
		const original_canvas_h = this.settings.canvas_height;

		// CHANGE CANVAS SIZE TO EXPORT SIZE
		this.canvas.width = export_with;
		this.canvas.height = export_height;
		this.settings.canvas_width = export_with;
		this.settings.canvas_height = export_height;


		const original_adjust_angle = this.settings.adjust_angle;
		this.settings.adjust_angle = adjust_angle ? 1 : 0;

		// RESIZE RENDER BUFFER TO REQUIRED SIZE
		const render_frames = this.render_frames;
		twgl.resizeFramebufferInfo(gl, render_frames.external_fb, this.attachments_float, export_with, export_height);
		//twgl.resizeFramebufferInfo(gl, render_frames.lut, this.attachments_float, this.settings.source_width, this.settings.source_height);
		twgl.resizeFramebufferInfo(gl, render_frames.screen, this.attachments_float, export_with, export_height);

		// LAST FRAMEBUFFER MUST BE INT WITH UNSIGNED_BYTE FOR PROPER EXPORT
		// SIZE OF POST BUFFER NEED ALSO BE REDUCED TO ORIGINAL FORMAT
		if (this.screen.has_framebuffer) {
			twgl.resizeFramebufferInfo(
				gl,
				render_frames.export,
				this.attachments_float,
				this.settings.format[0],
				this.settings.format[1],
			);
			twgl.resizeFramebufferInfo(
				gl,
				render_frames.framebuffer_upscale_view,
				this.attachments_int,
				export_with,
				export_height,
			);
		} else {
			twgl.resizeFramebufferInfo(gl, render_frames.export, this.attachments_int, export_with, export_height);
			twgl.resizeFramebufferInfo(gl, render_frames.framebuffer_upscale_view, this.attachments_float, export_with, export_height);
		}

		// PREPARE UPDATE FUNCTION
		

		let export_mode = 1;
		let scale = fullimage_width / this.settings.image_width;

		let input_origin = [offset_x/scale, offset_y/scale];
		let output_zone = [0, 0, export_with, export_height];
		

		// LAUNCH SCREEN GENERATION
		let array = new Uint8Array(export_with * export_height);

		this.update_engine("RENDER", input_origin, output_zone, scale, export_mode, () => {
			gl.readPixels(0, 0, export_with, export_height, gl.RED, gl.UNSIGNED_BYTE, array);

			// BACK CANVAS SIZE TO ORIGINAL VIEW SIZE
			this.canvas.width = original_canvas_w;
			this.canvas.height = original_canvas_h;
			this.settings.canvas_width = original_canvas_w;
			this.settings.canvas_height = original_canvas_h;
			this.settings.adjust_angle = original_adjust_angle;
			// RETURN CALLBACK WITH ARRAY
			callback(array, this.settings.color_id);
		});
	}

	set_lut(lut_array) {
		const gl = this.gl;
		this.delete_texture(this.settings.lut);
		this.settings.lut = twgl.createTexture(gl, {
			src: lut_array,
			format: gl.LUMINANCE,
			width: lut_array.length,
			wrap: gl.CLAMP_TO_EDGE,
			minMag: gl.LINEAR,
		});
		this.state.lut = false;
		this.state.screen = false;
		this.tick = 0;
	}

	set_size(canvas_w, canvas_h, format_w, format_h, output_format_w, output_format_h) {
		const gl = this.gl;
		const frames = this.view_frames;

		this.settings.canvas_width = canvas_w;
		this.settings.canvas_height = canvas_h;
		this.settings.format = [format_w, format_h];
		this.settings.output_format = [output_format_w, output_format_h];

		if (this.screen.has_framebuffer) {
			twgl.resizeFramebufferInfo(gl, frames.external_fb, this.attachments_float, format_w, format_h);
			twgl.resizeFramebufferInfo(gl, frames.lut, this.attachments_float, this.settings.source_width, this.settings.source_height);
			twgl.resizeFramebufferInfo(gl, frames.screen, this.attachments_float, format_w, format_h);
			twgl.resizeFramebufferInfo(gl, frames.export, this.attachments_float, format_w, format_h);
			twgl.resizeFramebufferInfo(gl, frames.framebuffer_upscale_view, this.attachments_float, canvas_w, canvas_h);

			if (frames.read && frames.write) {
				twgl.resizeFramebufferInfo(gl, frames.read, this.attachments_rg, format_w, format_h);
				twgl.resizeFramebufferInfo(gl, frames.write, this.attachments_rg, format_w, format_h);
			}
		} else {
			twgl.resizeFramebufferInfo(gl, frames.external_fb, this.attachments_float, canvas_w, canvas_h);
			twgl.resizeFramebufferInfo(gl, frames.lut, this.attachments_float, this.settings.source_width, this.settings.source_height);
			twgl.resizeFramebufferInfo(gl, frames.screen, this.attachments_float, canvas_w, canvas_h);
			twgl.resizeFramebufferInfo(gl, frames.export, this.attachments_float, canvas_w, canvas_h);
			twgl.resizeFramebufferInfo(gl, frames.framebuffer_upscale_view, this.attachments_float, canvas_w, canvas_h);
		}

		this.state.lut = false;
		this.state.screen = false;
		this.tick = 0;
	}

	set_screen(screen, format_w, format_h, callback) {
		this.loaded = false;
		// LET THE PREVIOUS SCREEN FREE ITS OWN GPU RESOURCES (OPTIONAL HOOK)
		if (this.screen != undefined && this.screen !== screen && typeof this.screen.dispose === "function") {
			this.screen.dispose(this);
		}
		this.screen = screen;
		this.state.screen = false;

		// DELETE PROGRAMS FROM THE PREVIOUS SCREEN (KEEP THE BASE PIPELINE MATERIALS)
		const base_materials = ["blit", "blit_rgba", "lut", "framebuffer_upscale_bicubic", "framebuffer_upscale_nearest"];
		for (const key of Object.keys(this.material)) {
			if (!base_materials.includes(key)) {
				this.delete_program_info(this.material[key]);
				delete this.material[key];
			}
		}

		this.set_linearisation(screen);
		this.set_dot_compensation_curve("none");
		///////////////////////////////
		// FINAL LOAD STEP AND CALLBACK
		const end_load = () => {
			this.set_size(
				this.settings.canvas_width,
				this.settings.canvas_height,
				format_w,
				format_h,
				format_w,
				format_h,
			);
			callback();
		};

		///////////////////////////////
		// CUSTOM START WITHOUT NORMAL SHADER
		if (screen.start != undefined) {
			screen.start(this, () => {
				this.load_custom_maps(function () {
					end_load();
				});
			});
		} else {
			this.load_shaders(
				{
					screen: ["shaders/rect.vert", screen.shader],
				},
				() => {
					this.load_custom_maps(function () {
						end_load();
					});
				},
			);
		}
	}

	set_linearisation(screen) {
		const gl = this.gl;

		let lut_linearisation;
		if (screen.linearisation != undefined) {
			lut_linearisation = Uint8Array.from(screen.linearisation);
		} else {
			lut_linearisation = Uint8Array.from([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115, 116, 117, 118, 119, 120, 121, 122, 123, 124, 125, 126, 127, 128, 129, 130, 131, 132, 133, 134, 135, 136, 137, 138, 139, 140, 141, 142, 143, 144, 145, 146, 147, 148, 149, 150, 151, 152, 153, 154, 155, 156, 157, 158, 159, 160, 161, 162, 163, 164, 165, 166, 167, 168, 169, 170, 171, 172, 173, 174, 175, 176, 177, 178, 179, 180, 181, 182, 183, 184, 185, 186, 187, 188, 189, 190, 191, 192, 193, 194, 195, 196, 197, 198, 199, 200, 201, 202, 203, 204, 205, 206, 207, 208, 209, 210, 211, 212, 213, 214, 215, 216, 217, 218, 219, 220, 221, 222, 223, 224, 225, 226, 227, 228, 229, 230, 231, 232, 233, 234, 235, 236, 237, 238, 239, 240, 241, 242, 243, 244, 245, 246, 247, 248, 249, 250, 251, 252, 253, 254, 255]);
		}

		this.delete_texture(this.settings.linearisation);
		this.settings.linearisation = twgl.createTexture(gl, {
			src: lut_linearisation,
			format: gl.LUMINANCE,
			width: lut_linearisation.length,
			wrap: gl.CLAMP_TO_EDGE,
			minMag: gl.LINEAR,
		});
	}

	set_dot_compensation_curve(profile) {
		const gl = this.gl;

		if (profile == undefined || dot_compensation_settings[profile] == undefined) {
			profile = "none";
		}

		let compensation_setting = dot_compensation_settings[profile];
		let curve = dot_compensation_curves[compensation_setting.curve];
		let curve_array = Uint8Array.from(curve);
		console.log(curve_array);
		this.settings.dot_compensation_multiplier = compensation_setting.multiplier;
		this.settings.dot_compensation_base_ruling = compensation_setting.base_ruling;
		this.delete_texture(this.settings.dot_compensation_curve);
		this.settings.dot_compensation_curve = twgl.createTexture(gl, {
			src: curve_array,
			format: gl.LUMINANCE,
			width: curve_array.length,
			wrap: gl.CLAMP_TO_EDGE,
			minMag: gl.LINEAR,
		});

		this.state.lut = false;
		this.state.screen = false;
	}

	load_custom_maps(callback) {
		let screen = this.screen;
		if (screen.maps != undefined) {
			const map = {};
			for (const [key, item] of Object.entries(screen.maps)) {
				map[item.name] = [asset_url(item.path), item.minMag];
			}
			//console.log(map);
			this.load_images(map, () => {
				callback();
				//console.log("ok", map);
			});
		} else {
			callback();
		}
	}

	set_setting(key, value) {
		// UPDATE SCREEN IF VALUE IS NEW
		const setting = this.settings[key];

		if (setting == undefined || (setting != undefined && setting != value)) {
			this.state.screen = false;
			this.tick = 0;
		}

		this.settings[key] = value;

		// CHANGE FRAMEBUFFER SIZE IF NEEDED BY SCREEN AND SETTING CHANGE
		if (
			(this.screen.has_framebuffer && key == "ruling") ||
			(this.screen.has_framebuffer && key == "dot_amount")
		) {
			let output_format_w = this.settings.output_format[0];
			let output_format_h = this.settings.output_format[1];
			let custom_format = this.screen.custom_fb_size(this.settings, value);
			//console.log(custom_format);
			this.set_size(
				this.settings.canvas_width,
				this.settings.canvas_height,
				custom_format[0],
				custom_format[1],
				output_format_w,
				output_format_h,
			);
		}
	}

	delete_program_info(material) {
		if (material == undefined || material == null || material.program == undefined) return;
		this.gl.deleteProgram(material.program);
	}

	delete_buffer_info(buffer_info) {
		if (buffer_info == undefined || buffer_info == null) return;
		const gl = this.gl;
		if (buffer_info.attribs != undefined) {
			for (const attrib of Object.values(buffer_info.attribs)) {
				if (attrib.buffer != undefined) gl.deleteBuffer(attrib.buffer);
			}
		}
		if (buffer_info.indices != undefined && buffer_info.indices != null) {
			gl.deleteBuffer(buffer_info.indices);
		}
	}

	delete_framebuffer_info(framebuffer_info) {
		if (framebuffer_info == undefined || framebuffer_info == null) return;
		const gl = this.gl;
		if (framebuffer_info.framebuffer != undefined) gl.deleteFramebuffer(framebuffer_info.framebuffer);
		if (framebuffer_info.attachments != undefined) {
			for (const attachment of framebuffer_info.attachments) {
				gl.deleteTexture(attachment);
			}
		}
	}

	delete_texture(texture) {
		if (texture != undefined && texture != null) this.gl.deleteTexture(texture);
	}

	dispose() {
		const gl = this.gl;
		if (this.worker != undefined) {
			this.worker.terminate();
		}

		// LET THE CURRENT SCREEN FREE ITS OWN GPU RESOURCES (OPTIONAL HOOK)
		if (this.screen != undefined && typeof this.screen.dispose === "function") {
			this.screen.dispose(this);
		}

		for (const material of Object.values(this.material)) {
			this.delete_program_info(material);
		}
		this.material = {};

		this.delete_buffer_info(this.mesh.quad);
		this.mesh = {};

		for (const frames of [this.view_frames, this.render_frames]) {
			for (const framebuffer_info of Object.values(frames)) {
				this.delete_framebuffer_info(framebuffer_info);
			}
		}
		this.view_frames = {};
		this.render_frames = {};

		for (const texture of Object.values(this.media)) {
			this.delete_texture(texture);
		}
		this.media = {};

		this.delete_texture(this.settings.lut);
		this.delete_texture(this.settings.linearisation);
		this.delete_texture(this.settings.dot_compensation_curve);
		this.delete_texture(this.screen != undefined ? this.screen.canvas_texture : null);
		this.settings.lut = null;
		this.settings.linearisation = null;
		this.settings.dot_compensation_curve = null;

		// DISABLE ALL VERTEX ATTRIB ARRAYS: THE SHARED CONTEXT KEEPS ENABLED
		// ATTRIBS FROM OTHER PROGRAMS, AND DELETED BUFFERS WOULD LEAVE
		// ENABLED ATTRIBS POINTING TO INVALID STORAGE.
		const max_attribs = gl.getParameter(gl.MAX_VERTEX_ATTRIBS);
		for (let i = 0; i < max_attribs; i++) {
			gl.disableVertexAttribArray(i);
		}
	}

	clear() {
		this.canvas.clearRect(0, 0, this.canvas.width, this.canvas.height);
		//this.gl.deleteFramebuffer(framebuffer);
	}
}

// FROM MODULE TO VANILLA
window.Engine = Engine;
window.twgl = twgl;
