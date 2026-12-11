(function() {
	const magic_number = 0.325;
	const max_texture_bytes = 1000 * 1000 * 1000;
	// Largest attachment resized to framebuffer size is R32F (attachments_float): external_fb/screen/export.
	const framebuffer_bytes_per_pixel = 4;

	function floor_to_multiple_of_8(value) {
		return value - (value % 8);
	}

	function fb_size_for_ruling(output_format, ruling) {
		const format_w = parseFloat(output_format[0]);
		const format_h = parseFloat(output_format[1]);
		const fb_size_w = floor_to_multiple_of_8(ruling * magic_number * format_w);
		const fb_size_h = floor_to_multiple_of_8(ruling * magic_number * format_h);
		return [fb_size_w, fb_size_h];
	}

	function max_ruling_for_setting(setting, output_format, texture_size) {
		const min = parseFloat(setting.min);
		const max = parseFloat(setting.max);
		const step = parseFloat(setting.step);
		const format_w = parseFloat(output_format[0]);
		const format_h = parseFloat(output_format[1]);
		const limit = parseFloat(texture_size);

		if (!limit || !format_w || !format_h || limit <= 0) {
			return max;
		}

		const continuous_max = Math.min(
			limit / (magic_number * format_w),
			limit / (magic_number * format_h),
		);

		let value = Math.floor((continuous_max + 1e-6) / step) * step;
		value = Math.min(value, max);
		value = Math.max(value, min);

		while (value > min) {
			const fb_size = fb_size_for_ruling(output_format, value);
			const fb_pixels = fb_size[0] * fb_size[1];
			if (
				fb_size[0] <= limit &&
				fb_size[1] <= limit &&
				fb_pixels * framebuffer_bytes_per_pixel <= max_texture_bytes
			) {
				break;
			}
			value -= step;
		}

		return value;
	}

	return {
		slug: "turing",
		name: {
			"EN": "Turing",
			"FR": "Turing"
		},
		description: {
			"EN": "Iterative algorithm inspired by Alan Turing's work on morphogenesis",
			"FR": "Algorithme itératif inspiré de travaux d’Alan Turing sur la morphogénèse"
		},
		is_timebased: true,
		possible_moire: false,
		has_framebuffer: true,
		framebuffer_upscale: "bicubic",
		has_custom_pipeline: false,
		shader: null,
		linearisation: [0,10,11,12,13,13,14,14,15,15,15,15,16,16,16,17,17,17,18,18,18,18,18,19,19,19,20,20,20,20,21,21,21,22,22,22,22,22,23,23,23,24,24,24,25,25,25,26,26,26,27,27,27,28,28,29,29,30,30,30,31,31,31,32,32,33,33,34,34,35,35,36,36,36,37,37,38,38,39,39,40,40,41,42,42,43,43,44,45,45,46,47,47,48,49,49,50,50,51,51,52,52,53,53,54,55,56,57,58,58,59,60,60,61,62,63,63,64,65,65,66,67,67,68,69,70,71,72,74,75,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,90,92,93,94,95,96,98,99,100,101,103,104,105,106,108,108,109,111,112,113,115,116,117,118,119,120,122,123,124,125,127,128,129,131,133,133,135,137,138,140,141,142,144,145,147,149,150,152,154,155,157,158,160,162,163,165,167,169,170,173,174,176,177,180,182,183,185,187,190,192,194,196,197,199,201,203,204,206,208,210,212,213,214,216,218,219,220,221,223,224,225,226,227,228,229,230,231,231,232,233,234,235,236,236,237,238,239,240,244,255],
		settings: [
			{
				label: {
					"EN": "Ruling",
					"FR": "Linéature"
				},
				slug: "ruling",
				type: "slider",
				min: 5,
				max: 100,
				value: 20,
				step: 5,
				unit: "lpi",
				warning_large: true,
				uniform: "ruling",
				process_to_uniform: x => x
			},
			{
				label: {
					"EN": "Iterations",
					"FR": "Itérations"
				},
				slug: "iterations",
				type: "slider",
				min: 100,
				max: 3000,
				value: 2000,
				step: 100,
				unit: "",
				uniform: "iterations",
				process_to_uniform: x => x
			},
			{
				label: {
					"EN": "Continuity",
					"FR": "Continuité"
				},
				slug: "continuity",
				type: "slider",
				min: 0,
				max: 100,
				value: 66,
				step: 1,
				unit: "%",
				uniform: "continuity",
				process_to_uniform: x => x / 100
			}
		],
		start(engine, callback) {
			engine.load_shaders({
				screen: [
					"shaders/rect.vert",
					"screens/turing/turing_draw.frag"
				],
				feedback: [
					"shaders/rect.vert",
					"screens/turing/turing_buffer.frag"
				]
			}, () => {
				engine.state.screen = false;
				engine.should_update = true;
				engine.tick = 0;

				let image_w = engine.settings.format[0];
				let image_h = engine.settings.format[1];

				engine.view_frames.read = twgl.createFramebufferInfo(engine.gl, engine.attachments_rg, image_w, image_h);
				engine.view_frames.write = twgl.createFramebufferInfo(engine.gl, engine.attachments_rg, image_w, image_h);

				callback();
			});
		},
		custom_fb_size(engine_settings, slider_input) {
			const max = max_ruling_for_setting(this.settings[0], engine_settings.output_format, engine_settings.texture_size);
			const input = Math.min(parseFloat(slider_input), max);
			const fb_size = fb_size_for_ruling(engine_settings.output_format, input);
			console.log("turing custom_fb_size", {
				color_id: engine_settings.color_id,
				texture_size: engine_settings.texture_size,
				output_format: engine_settings.output_format,
				slider_input: slider_input,
				max_ruling: max,
				input: input,
				fb_size: fb_size,
				fb_bytes: fb_size[0] * fb_size[1] * framebuffer_bytes_per_pixel,
			});
			return fb_size;
		},
		max_ruling(output_format, texture_size) {
			return max_ruling_for_setting(this.settings[0], output_format, texture_size);
		},
		update(engine, callback) {
			const frames = [engine.view_frames.read, engine.view_frames.write];
			const read = frames[(engine.tick) % 2];
			const write = frames[(engine.tick + 1) % 2];
			const iterations = engine.screen.settings[1].value;

			let image_w = engine.settings.format[0];
			let image_h = engine.settings.format[1];
			let progress = Math.floor((engine.tick / iterations) * 100);
			emitter.emit('show_progress', { progress: progress, color_id: engine.settings.color_id });

			if (engine.tick < iterations) {

				// FEEDBACK
				engine.settings.image = engine.view_frames.lut.attachments[0];
				engine.settings.tick = engine.tick;
				engine.settings.feedback = read.attachments[0];
				engine.tick += 1;
				engine.draw(engine.material.feedback, engine.mesh.quad, write.framebuffer, [0, 0, image_w, image_h]);

				// RENDER
				engine.settings.image = engine.view_frames.lut.attachments[0];
				engine.settings.feedback = write.attachments[0];
				engine.draw(engine.material.screen, engine.mesh.quad, engine.view_frames.external_fb.framebuffer, [0, 0, image_w, image_h]);

				engine.should_update = true;
				callback()

			} else {
				// END FEEDBACK
				emitter.emit('hide_progress', { color_id: engine.settings.color_id });
				engine.should_update = false;
				engine.state.screen = true;
				if (callback != undefined) callback();
			}
		}
	};
});
