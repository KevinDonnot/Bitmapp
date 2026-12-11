(function() {
	return {
		slug: "error_diffusion",
		name: {
			"EN": "Error diffusion",
			"FR": "Diffusion d’erreur"
		},
		description: {
			"EN": "Error diffusion algorithms featuring 12 historical diffusion models",
			"FR": "Algorithmes de diffusion d’erreur comportant 12 modèles de diffusion historiques"
		},
		is_timebased: false,
		possible_moire: true,
		has_framebuffer: true,
		framebuffer_upscale: "nearest",
		has_custom_pipeline: false,
		shader: "screens/error_diffusion/error_diffusion.frag",
		worker: "screens/error_diffusion/error_diffusion.worker.js",
		linearisation: [0,2,3,4,5,5,6,7,7,8,9,9,10,10,11,11,12,13,14,14,15,16,17,17,18,19,20,21,21,22,23,24,24,25,26,27,28,29,30,30,31,32,33,34,35,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,50,51,51,53,54,54,55,58,59,59,60,61,62,63,64,65,66,67,68,69,70,71,73,74,75,76,77,78,79,81,82,83,84,85,87,88,89,90,91,93,94,95,96,98,99,100,102,103,104,105,107,108,109,111,112,113,115,116,117,118,119,120,122,123,124,126,127,128,130,132,133,134,136,137,138,139,140,141,143,144,145,147,148,149,151,152,153,154,156,157,158,159,161,162,163,164,166,167,168,169,170,172,173,174,175,176,177,179,180,181,182,183,184,185,186,188,189,190,191,192,193,194,195,196,196,197,198,199,201,201,202,203,204,205,206,207,208,209,210,211,212,213,213,214,215,216,217,218,219,220,220,221,222,223,224,225,226,226,227,228,229,230,230,231,232,233,234,234,235,236,237,237,238,239,240,240,241,242,243,243,244,245,246,246,247,248,248,249,250,250,251,252,252,253],
		settings: [
			{
				label: {
					"EN": "Ruling",
					"FR": "Linéature"
				},
				slug: "ruling",
				type: "slider",
				min: 5,
				max: 180,
				value: 20,
				step: 5,
				unit: "lpi",
				uniform: "ruling",
				process_to_uniform: x => x
			},
			{
				label: {
					"EN": "Algorithm",
					"FR": "Algorithme"
				},
				slug: "algorithm",
				type: "radio",
				value: 4,
				all_values: [
					{
						mode: 0,
						label: {
							"EN": "Simple 1D",
							"FR": "Simple 1D"
						}
					},
					{
						mode: 1,
						label: {
							"EN": "Simple 2D",
							"FR": "Simple 2D"
						}
					},
					{
						mode: 2,
						label: {
							"EN": "Floyd-Steinberg",
							"FR": "Floyd-Steinberg"
						}
					},
					{
						mode: 3,
						label: {
							"EN": "JaJuNi",
							"FR": "JaJuNi"
						}
					},
					{
						mode: 4,
						label: {
							"EN": "Fan",
							"FR": "Fan"
						}
					},
					{
						mode: 5,
						label: {
							"EN": "Shiau-Fan",
							"FR": "Shiau-Fan"
						}
					},
					{
						mode: 6,
						label: {
							"EN": "Stucki",
							"FR": "Stucki"
						}
					},
					{
						mode: 7,
						label: {
							"EN": "Burkes",
							"FR": "Burkes"
						}
					},
					{
						mode: 8,
						label: {
							"EN": "Sierra",
							"FR": "Sierra"
						}
					},
					{
						mode: 9,
						label: {
							"EN": "Sierra 2",
							"FR": "Sierra 2"
						}
					},
					{
						mode: 10,
						label: {
							"EN": "Sierra Lite",
							"FR": "Sierra économique"
						}
					},
					{
						mode: 11,
						label: {
							"EN": "Atkinson",
							"FR": "Atkinson"
						}
					}
				],
				should_reset_buffer: true,
				uniform: "r_algorithm",
				process_to_uniform: x => x
			},
			{
				label: {
					"EN": "Serpentine",
					"FR": "Boustrophédon"
				},
				slug: "serpentine",
				type: "checkbox",
				value: false,
				should_reset_buffer: true,
				uniform: "r_serpentine",
				process_to_uniform: x => x ? 1 : 0
			},
			{
				label: {
					"EN": "Fusion",
					"FR": "Fusion"
				},
				slug: "fusion",
				type: "slider",
				min: 0,
				max: 100,
				value: 0,
				step: 1,
				unit: "%",
				uniform: "fusion",
				process_to_uniform: x => x / 100
			}
		],
		custom_fb_size(settings, slider_input) {
			let output_format_w = settings.output_format[0];
			let output_format_h = settings.output_format[1];
			let magic_number = 3;

			let fb_size_w = (output_format_w * slider_input / 25.4 * magic_number) ;
			fb_size_w -= fb_size_w % 8;

			let fb_size_h = (output_format_h * slider_input / 25.4 * magic_number) ;
			fb_size_h -= fb_size_h % 8;

			return [fb_size_w, fb_size_h]
		},
		update(engine, callback) {
			let etat = "PROCESSING";
			engine.should_update = false;
			let width = parseInt(engine.settings.format[0]);
			let height = parseInt(engine.settings.format[1]);

			// CREATE WORKER
			if (engine.worker != undefined) {
				engine.worker.terminate();
			}
			engine.worker = new Worker(asset_url(engine.screen.worker));
			
			// IMAGE DATA PREPARATION
			const array = new Uint8Array(width*height);
			const buffer = twgl.createFramebufferInfo(engine.gl, [{ format: engine.gl.RED, internalFormat: engine.gl.R8 }], width, height);
			
			// DRAW IMAGE INTO BUFFER AND READ THE PIXELS
            engine.settings.image = engine.view_frames.lut.attachments[0];
			engine.draw(engine.material.blit, engine.mesh.quad, buffer.framebuffer, [0, 0, width, height]);
			engine.gl.readPixels(0, 0, width, height, engine.gl.RED, engine.gl.UNSIGNED_BYTE, array);
			engine.delete_framebuffer_info(buffer);
	

			// SETTINGS FOR THE WORKER
			const settings = {};
			for (const [key, item] of Object.entries(engine.settings)) {
				let value = item;
				if (typeof value === 'number') {
					settings[key] = value;
				}
			}
			
			// SEND MESSAGE TO WORKER
			engine.worker.postMessage({
				array: array, 
				width: width,
				height: height,
				settings: settings,
			});
			

			/////////////////////////////////////////
			// RECEIVE MESSAGE FROM WORKER
			engine.worker.onmessage = (event) => {

				if (event.data.type == "in_progress") {
					let progress = Math.floor((event.data.progress / event.data.total) * 100);
					emitter.emit('show_progress', { progress: progress, color_id: engine.settings.color_id });

				} else if (event.data.type == "done") {
					const array = event.data.array;
					const width = event.data.width;
					const height = event.data.height;

					// CREATE TEXTURE FROM THE COMPUTATION
					engine.delete_texture(engine.media.worker);
					engine.media.worker = twgl.createTexture(engine.gl, {
						src: array,
						format: engine.gl.RED,
						internalFormat: engine.gl.R8,
						minMag: engine.gl.NEAREST,
						flipY: false,
						width: width,
						height: height,
					});

					// DRAW INTO A BUFFER FOR OUTPUT
					engine.settings.image = engine.media.worker;
					engine.draw(engine.material.blit, engine.mesh.quad, engine.view_frames.external_fb.framebuffer, [0, 0, width, height]);
					//engine.result = engine.view_frames.external_fb.attachments[0];
					callback();
					emitter.emit('hide_progress', { color_id: engine.settings.color_id });
					//hide_progress();
				} 
			}
            engine.state.screen = true;
		}
	};
});
