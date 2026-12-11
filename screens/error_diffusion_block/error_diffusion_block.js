(function() {
	return {
		slug: "error_diffusion_block",
		name: {
			"EN": "Error diffusion (blocks)",
			"FR": "Diffusion d’erreur (blocs)"
		},
		description: {
			"EN": "Block-based error diffusion algorithm inspired by Samuel Hocevar's work",
			"FR": "Algorithme de diffusion d’erreur par blocs, inspiré des travaux de Samuel Hocevar"
		},
		is_timebased: false,
		possible_moire: true,
		has_framebuffer: true,
		framebuffer_upscale: "nearest",
		has_custom_pipeline: false,
		shader: "screens/error_diffusion_block/error_diffusion_block.frag",
		worker: "screens/error_diffusion_block/error_diffusion_block.worker.js",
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

			let fb_size_w = (output_format_w * slider_input / 25.4 * 4) ;
			fb_size_w -= fb_size_w % 24;

			let fb_size_h = (output_format_h * slider_input / 25.4 * 4) ;
			fb_size_h -= fb_size_h % 24;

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

					engine.settings.image = engine.media.worker;
					engine.draw(engine.material.blit, engine.mesh.quad, engine.view_frames.external_fb.framebuffer, [0, 0, width, height]);
					engine.result = engine.view_frames.external_fb.attachments[0];
					callback();
					emitter.emit('hide_progress', { color_id: engine.settings.color_id });
					//hide_progress();
				} 
			}
            engine.state.screen = true;
		}
	};
});
