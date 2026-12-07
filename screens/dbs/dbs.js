(function() {
	return {
		slug: "dbs",
		name: {
			"EN": "Direct Binary Search (DBS)",
			"FR": "Recherche Binaire Directe (DBS)"
		},
		is_timebased: true,
		possible_moire: false,
		has_framebuffer: true,
		framebuffer_upscale: "nearest",
		has_custom_pipeline: false,
		shader: null,
		settings: [
			{
				label: {
					"EN": "Ruling",
					"FR": "Linéature"
				},
				slug: "ruling",
				type: "slider",
				min: 5,
				max: 150,
				value: 30,
				step: 5,
				unit: "lpi",
				warning_large: true,
				uniform: "ruling",
				process_to_uniform: x => x
			},
		],

		start(engine, callback) {
			engine.load_shaders({
				screen: [
					"shaders/rect.vert",
					"screens/dbs/dbs_draw.frag"
				],
				feedback: [
					"shaders/rect.vert",
					"screens/dbs/dbs_buffer.frag"
				]
			}, () => {
				engine.state.screen = false;
				engine.should_update = true;
				engine.tick = 0;

				let image_w = engine.settings.format[0];
				let image_h = engine.settings.format[1];

				engine.view_frames.read = twgl.createFramebufferInfo(engine.gl, engine.attachments_rgba, image_w, image_h);
				engine.view_frames.write = twgl.createFramebufferInfo(engine.gl, engine.attachments_rgba, image_w, image_h);

				this._update_dbs_textures(engine);

				callback();
			});
		},

		_update_dbs_textures(engine) {
			const gl = engine.gl;
			// Gaussien 7x7 (C, d = 1) -> autocorrelation 13x13, rayon 6
			const gR = 3;
			const G_SIZE = 7;
			const cpp_r = 6;
			const CPP_SIZE = 13;
			const sigma = 1.0;

			const g = new Float32Array(G_SIZE * G_SIZE);
			for (let y = -gR; y <= gR; y++) {
				for (let x = -gR; x <= gR; x++) {
					// C : gf = exp(-(k^2+l^2)/(2*d^2)), d = sigma
					g[(y + gR) * G_SIZE + (x + gR)] = Math.exp(-(x * x + y * y) / (2 * sigma * sigma));
				}
			}

			// CPP = AUTOCORRÉLATION COMPLÈTE DE GF -> 13x13 (lags -6..+6)
			const cpp = new Float32Array(CPP_SIZE * CPP_SIZE);
			for (let dy = -cpp_r; dy <= cpp_r; dy++) {
				for (let dx = -cpp_r; dx <= cpp_r; dx++) {
					let acc = 0.0;
					for (let y = -gR; y <= gR; y++) {
						const y2 = y + dy;
						if (y2 < -gR || y2 > gR) continue;
						for (let x = -gR; x <= gR; x++) {
							const x2 = x + dx;
							if (x2 < -gR || x2 > gR) continue;
							acc += g[(y + gR) * G_SIZE + (x + gR)] * g[(y2 + gR) * G_SIZE + (x2 + gR)];
						}
					}
					cpp[(dy + cpp_r) * CPP_SIZE + (dx + cpp_r)] = acc;
				}
			}

			engine.delete_texture(engine.settings.dbs_cpp_tex);

			engine.settings.dbs_cpp_tex = twgl.createTexture(gl, {
				src: cpp,
				width: CPP_SIZE,
				height: CPP_SIZE,
				internalFormat: gl.R32F,
				format: gl.RED,
				type: gl.FLOAT,
				minMag: gl.NEAREST,
				wrap: gl.CLAMP_TO_EDGE,
				flipY: false
			});
		},

		custom_fb_size(settings, slider_input) {
			const magic_number = 0.12;
			let output_format_w = settings.output_format[0];
			let output_format_h = settings.output_format[1];

			let fb_size_w = slider_input * magic_number * output_format_w;
			fb_size_w -= fb_size_w % 8;

			let fb_size_h = slider_input * magic_number * output_format_h;
			fb_size_h -= fb_size_h % 8;

			return [Math.max(16, fb_size_w), Math.max(16, fb_size_h)];
		},

		update(engine, callback) {
			const frames = [engine.view_frames.read, engine.view_frames.write];
			// PARAMÈTRES FIXES (DÉFAUTS) : 4 balayages, init bruit bleu, 12 sous-passes/image
			const SWEEPS = 4;
			const SUB_PASSES = 12;

			let image_w = engine.settings.format[0];
			let image_h = engine.settings.format[1];

			const gl = engine.gl;
			for (const fb of frames) {
				gl.bindTexture(gl.TEXTURE_2D, fb.attachments[0]);
				gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
				gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
			}

			// 2 PASSES D'INITIALISATION + 4 * 169 PHASES (13x13)
			const GRID_STEP = 13;
			const TOTAL_PHASES = GRID_STEP * GRID_STEP;
			const total_passes = 2 + SWEEPS * TOTAL_PHASES;

			let progress = Math.min(100, Math.floor((engine.tick / total_passes) * 100));
			emitter.emit('show_progress', { progress: progress, color_id: engine.settings.color_id });

			if (engine.tick < total_passes) {
				const passes_to_run = (engine.tick < 2) ? 1 : SUB_PASSES;

				for (let s = 0; s < passes_to_run && engine.tick < total_passes; s++) {
					const read = frames[engine.tick % 2];
					const write = frames[(engine.tick + 1) % 2];

					const phase_idx = engine.tick < 2 ? 0 : ((engine.tick - 2) * 37) % TOTAL_PHASES;
					const phase_x = phase_idx % GRID_STEP;
					const phase_y = Math.floor(phase_idx / GRID_STEP);

					engine.settings.image = engine.view_frames.lut.attachments[0];
					engine.settings.feedback = read.attachments[0];
					engine.settings.tick = engine.tick;
					engine.settings.dbs_phase = [phase_x, phase_y];

					engine.draw(engine.material.feedback, engine.mesh.quad, write.framebuffer, [0, 0, image_w, image_h]);
					engine.tick += 1;
				}

				const latest = frames[engine.tick % 2];
				engine.settings.image = engine.view_frames.lut.attachments[0];
				engine.settings.feedback = latest.attachments[0];
				engine.draw(engine.material.screen, engine.mesh.quad, engine.view_frames.external_fb.framebuffer, [0, 0, image_w, image_h]);

				engine.should_update = true;
				callback();
			} else {
				emitter.emit('hide_progress', { color_id: engine.settings.color_id });
				engine.should_update = false;
				engine.state.screen = true;
				if (callback != undefined) callback();
			}
		}
	};
});
