(function() {
	return {
		slug: "voronoi",
		name: {
			"EN": "Voronoi",
			"FR": "Voronoï"
		},
		is_timebased: true,
		possible_moire: false,
		has_framebuffer: true,
		framebuffer_upscale: "bicubic",
		has_custom_pipeline: false,
		shader: null,
		worker: "screens/voronoi/voronoi.worker.js",
		linearisation: [0,1,7,12,15,18,21,23,26,27,30,31,33,34,36,38,39,40,42,44,45,46,47,49,50,51,52,53,54,55,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,102,103,103,104,105,107,108,109,110,111,112,113,114,116,116,117,119,120,121,122,123,124,125,126,128,128,129,130,132,133,133,135,136,137,138,139,140,141,142,144,145,145,146,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,167,168,168,169,170,171,172,174,174,175,176,177,178,179,180,181,182,183,183,184,185,186,187,188,189,190,191,192,193,194,194,195,196,197,198,198,199,200,201,202,202,203,204,205,206,207,207,208,209,210,211,212,212,213,213,214,215,215,216,217,218,219,219,220,221,221,222,223,223,224,225,226,226,227,228,228,229,230,230,231,231,232,233,234,234,235,235,236,237,237,238,238,239,240,240,241,242,242,243,244,244,245,245,246,247,247,248,248,249,249,250,250,251,251,252,253,253,254,255,255,255],
		settings: [
			{
				label: {
					"EN": "Dot amount",
					"FR": "Nombre de points"
				},
				slug: "dot_amount",
				type: "slider",
				min: 1000,
				max: 50000,
				value: 1000,
				step: 1000,
				unit: "",
				uniform: "dot_amount",
				process_to_uniform: x => x
			},
			{
				label: {
					"EN": "Size modulation",
					"FR": "Modulation de taille"
				},
				slug: "size_modulation",
				type: "checkbox",
				value: true,
				should_reset_buffer: true,
				uniform: "size_modulation",
				process_to_uniform: x => x ? 1 : 0
			},
			{
				label: {
					"EN": "Dot size",
					"FR": "Taille des points"
				},
				slug: "size_adjust",
				type: "slider",
				min: 50,
				max: 150,
				value: 100,
				step: 1,
				unit: "%",
				should_reset_buffer: true,
				uniform: "size_adjust",
				process_to_uniform: x => x / 100
			}
		],
		start(engine, callback) {
			engine.load_shaders({
				screen: [
					"shaders/rect.vert",
					"shaders/blit.frag"
				]
			}, () => {
				engine.state.screen = false;
				engine.should_update = true;
				engine.tick = 0;
				engine.framebuffer_ready = false

				callback();
			});
		},
		custom_fb_size(settings, slider_input) {
			let output_format_w = settings.output_format[0];
			let output_format_h = settings.output_format[1];

			let base_size = 2000;
			let custom_format = [];
			let ratio = output_format_h/output_format_w;

			if (output_format_w > output_format_h) {
				custom_format[0] = base_size;
				custom_format[1] = Math.floor(base_size * ratio);
			} else {
				custom_format[0] = Math.floor(base_size * 1/ratio);
				custom_format[1] = base_size;
			}
			return custom_format;
		},
		update(engine, callback) {
			
			// FIRST UPDATE : GENERATE DATA
			if (engine.tick == 0) {
				const number = Math.floor(engine.settings.dot_amount);
				const size_adjust = engine.settings.size_adjust;
				const color_count = engine.settings.color_count;
				const format_w = engine.settings.format[0];
				const format_h = engine.settings.format[1];
				const canvas_w = engine.settings.canvas_width;
				const canvas_h = engine.settings.canvas_height;

				// IMAGE DATA PREPARATION
				const image_array = new Float32Array(format_w * format_h);
				const buffer = twgl.createFramebufferInfo(
					engine.gl,
					[{ format: engine.gl.RED, internalFormat: engine.gl.R32F }],
					format_w,
					format_h,
				);

				// DRAW IMAGE INTO BUFFER AND READ THE PIXELS
				engine.settings.image = engine.view_frames.lut.attachments[0];
				engine.draw(engine.material.blit, engine.mesh.quad, buffer.framebuffer, [0, 0, format_w, format_h]);
				engine.gl.readPixels(0, 0, format_w, format_h, engine.gl.RED, engine.gl.FLOAT, image_array);
				engine.delete_framebuffer_info(buffer);

				// SEND MESSAGE TO WORKER
				// CREATE WORKER
				if (engine.worker != undefined) {
					engine.worker.terminate();
				}
				engine.worker = new Worker(engine.screen.worker, { type: "module" });
				engine.worker.postMessage({
					image_array,
					format_w,
					format_h,
					number,
					color_count
				});

				engine.tick++;
				emitter.emit('show_progress', { progress: 0, color_id: engine.settings.color_id });

				engine.screen.temp_canvas = new OffscreenCanvas(format_w, format_h);
				engine.screen.temp_context = engine.screen.temp_canvas.getContext('2d');
				const DOUBLE_PI = 6.28318530718;

				/////////////////////////////////////////
				// RECEIVE MESSAGE FROM WORKER
				engine.worker.onmessage = (event) => {

					const points = event.data[0];
					const weight = event.data[1];
					const progress_event = event.data[2];
					const context = engine.screen.temp_context;

					context.fillStyle = "#fff";
					context.fillRect(0, 0, format_w, format_h);
					context.beginPath();
					context.fillStyle = "#000";

					const size_modulation = engine.settings.size_modulation;
					const fixed_radius = Math.sqrt(100000/number)*1.7*size_adjust;

					// DRAW EACH POINT
					for (let i = 0; i < points.length; i += 2) {
						const x = points[i];
						const y = points[i + 1];
						let radius = fixed_radius;
						if (size_modulation > 0.5) {
							radius = Math.sqrt(weight[i / 2]) * size_adjust / 1.6;
						}
						context.moveTo(x + radius, y);
						context.arc(x, y, radius, 0, DOUBLE_PI);
					}
					
					context.fill();


					/////////////////////
					// GET CONTEXT DATA AND SEND TO WEBGL TEXTURE
					let imageData = context.getImageData(0, 0, format_w, format_h);

					engine.delete_texture(engine.screen.canvas_texture);
					engine.screen.canvas_texture = twgl.createTexture(engine.gl, {
						src: imageData.data,
						flipY: false,
						wrap: engine.gl.CLAMP_TO_EDGE,
						minMag: engine.gl.NEAREST,
						format: engine.gl.RGBA,
						internalFormat: engine.gl.RGBA8,
						unpackAlignment: 1,
						width: format_w,
						height: format_h,
					});

					engine.settings.image = engine.screen.canvas_texture;
					engine.draw(engine.material.blit, engine.mesh.quad, engine.view_frames.external_fb.framebuffer, [0, 0, format_w, format_h]);
					engine.result = engine.view_frames.external_fb.attachments[0];
					
					// SHOW PROGRESS
					if (Number.isInteger(progress_event)) {
						emitter.emit('show_progress', { progress: progress_event, color_id: engine.settings.color_id });
					} else {
						emitter.emit("hide_progress", { color_id: engine.settings.color_id });
					}

					/////////////////////
					// DONE
					engine.framebuffer_ready = true;
					engine.should_update = false;
					engine.state.screen = true;

				};
				callback();
			} else {
				if (engine.framebuffer_ready) {
					callback();
					// DRAW
				}
			}
		}
	};
});
