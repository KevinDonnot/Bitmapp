(function() {
	const K = 8;
	const HALF = 4;
	const BITS = 3;
	const SPATIAL_WINDOWING_SIGMA = 3.0;
	const GABOR_SIGMA = 1.6;
	const THRESHOLD_FILTER_HALFLENGTH = 5;
	const THRESHOLD_FILTER_LENGTH = 11;
	const PI = Math.PI;

	function build_spatial_spectral(K) {
		const half = K / 2;
		const spatial = new Float32Array(K * K);
		const spectral = new Float32Array(K * K);
		for (let i = 0; i < K; i++) {
			for (let j = 0; j < K; j++) {
				const sx = i - half;
				const sy = j - half;
				spatial[i * K + j] = Math.exp(-(sx * sx + sy * sy) / (2 * SPATIAL_WINDOWING_SIGMA * SPATIAL_WINDOWING_SIGMA));
				const x = i < half ? i : i - K;
				const y = j < half ? j : j - K;
				const r = Math.sqrt(x * x + y * y) / K;
				const sigma = r < 0.28 ? 0.12 : 0.33;
				spectral[i * K + j] = (r + 0.03) * Math.exp(-((r - 0.28) * (r - 0.28)) / (2 * sigma * sigma));
			}
		}
		return { spatial: spatial, spectral: spectral };
	}

	function fft_roots(K) {
		const out = new Float32Array(K * 4);
		for (let i = 0; i < K; i++) {
			const a = -2 * PI * i / K;
			out[i * 4] = Math.cos(a);
			out[i * 4 + 1] = Math.sin(a);
			out[i * 4 + 2] = 0;
			out[i * 4 + 3] = 1;
		}
		return out;
	}

	function build_gabor(K) {
		const half = K / 2;
		const filter_count = K * (half + 1);
		const out = new Float32Array(filter_count * THRESHOLD_FILTER_LENGTH * THRESHOLD_FILTER_LENGTH);
		let o = 0;
		for (let fx = 0; fx < K; fx++) {
			for (let fy = 0; fy <= half; fy++) {
				const ux = fx * 2 * PI / K;
				const uy = fy * 2 * PI / K;
				let sum = 0;
				for (let i = 0; i < THRESHOLD_FILTER_LENGTH; i++) {
					const x = i - THRESHOLD_FILTER_HALFLENGTH;
					for (let j = 0; j < THRESHOLD_FILTER_LENGTH; j++) {
						const y = j - THRESHOLD_FILTER_HALFLENGTH;
						sum += Math.cos(x * ux + y * uy) * Math.exp(-(x * x + y * y) / (2 * GABOR_SIGMA * GABOR_SIGMA));
					}
				}
				const offset = -sum / (THRESHOLD_FILTER_LENGTH * THRESHOLD_FILTER_LENGTH);
				for (let i = 0; i < THRESHOLD_FILTER_LENGTH; i++) {
					const x = i - THRESHOLD_FILTER_HALFLENGTH;
					for (let j = 0; j < THRESHOLD_FILTER_LENGTH; j++) {
						const y = j - THRESHOLD_FILTER_HALFLENGTH;
						out[o++] = Math.cos(x * ux + y * uy) * Math.exp(-(x * x + y * y) / (2 * GABOR_SIGMA * GABOR_SIGMA)) + offset;
					}
				}
			}
		}
		return out;
	}

	function make_texture(engine, floats, width, height, format, internal_format) {
		return twgl.createTexture(engine.gl, {
			src: floats,
			width: width,
			height: height,
			format: format,
			internalFormat: internal_format,
			type: engine.gl.FLOAT,
			minMag: engine.gl.NEAREST,
			wrap: engine.gl.CLAMP_TO_EDGE,
			flipY: false,
		});
	}

	function set_media(engine, key, texture) {
		if (engine.media[key] != undefined) {
			engine.delete_texture(engine.media[key]);
		}
		engine.media[key] = texture;
		return texture;
	}

	function build_analysis_textures(engine) {
		const gl = engine.gl;
		const ws = build_spatial_spectral(K);
		const window_data = new Float32Array(K * K * 4);
		for (let i = 0; i < K * K; i++) {
			window_data[i * 4] = ws.spatial[i];
			window_data[i * 4 + 1] = ws.spectral[i];
			window_data[i * 4 + 2] = 0;
			window_data[i * 4 + 3] = 1;
		}
		set_media(engine, "saed_window_k" + K, make_texture(engine, window_data, K, K, gl.RGBA, gl.RGBA32F));
		set_media(engine, "saed_fft_roots_k" + K, make_texture(engine, fft_roots(K), K, 1, gl.RGBA, gl.RGBA32F));

		const gabor = build_gabor(K);
		const gabor_width = 256;
		const gabor_height = Math.ceil(gabor.length / gabor_width);
		const gabor_padded = new Float32Array(gabor_width * gabor_height);
		gabor_padded.set(gabor.subarray(0, gabor_width * gabor_height));
		set_media(engine, "saed_gabor_k" + K, make_texture(engine, gabor_padded, gabor_width, gabor_height, gl.RED, gl.R32F));
	}

	function free_framebuffers(engine) {
		const s = engine.saed;
		if (s == undefined || s.fbs == undefined) return;
		for (const key of Object.keys(s.fbs)) {
			engine.delete_framebuffer_info(s.fbs[key]);
		}
		s.fbs = {};
		s.fb_w = 0;
		s.fb_h = 0;
	}

	function ensure_framebuffers(engine, w, h) {
		const s = engine.saed;
		if (s.fb_w == w && s.fb_h == h) return;
		free_framebuffers(engine);
		const gl = engine.gl;
		s.fbs = {
			mrt: twgl.createFramebufferInfo(gl, [engine.attachments_rgba[0], engine.attachments_rgba[0]], w, h),
		};
		s.fb_w = w;
		s.fb_h = h;
	}

	return {
		slug: "structure_aware",
		name: {
			"EN": "Structure-aware",
			"FR": "Lecture de forme"
		},
		is_timebased: false,
		possible_moire: true,
		has_framebuffer: true,
		framebuffer_upscale: "nearest",
		has_custom_pipeline: false,
		shader: null,
		worker: "screens/structure_aware/structure_aware.worker.js",
		settings: [
			{
				label: { "EN": "Ruling", "FR": "Linéature" },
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
				label: { "EN": "Noise", "FR": "Bruit" },
				slug: "noise",
				type: "slider",
				min: 0,
				max: 200,
				value: 100,
				step: 1,
				unit: "%",
				should_reset_buffer: true,
				uniform: "noise",
				process_to_uniform: x => x / 100
			}
		],
		custom_fb_size(settings, slider_input) {
			let output_format_w = settings.output_format[0];
			let output_format_h = settings.output_format[1];
			let magic_number = 3;
			let fb_size_w = (output_format_w * slider_input / 25.4 * magic_number);
			fb_size_w -= fb_size_w % 8;
			let fb_size_h = (output_format_h * slider_input / 25.4 * magic_number);
			fb_size_h -= fb_size_h % 8;
			return [fb_size_w, fb_size_h]
		},
		start(engine, callback) {
			engine.saed = { fbs: {}, fb_w: 0, fb_h: 0 };
			free_framebuffers(engine);
			if (engine.saed_dispose_wrapped != true) {
				engine.saed_dispose_wrapped = true;
				const dispose_engine = engine.dispose.bind(engine);
				engine.dispose = function() {
					free_framebuffers(engine);
					dispose_engine();
				};
			}
			const base = "screens/structure_aware/";
			engine.load_shaders({
				analysis: ["shaders/rect.vert", base + "shaders/analysis_k8.frag"],
			}, () => {
				build_analysis_textures(engine);
				engine.state.screen = false;
				engine.should_update = true;
				engine.tick = 0;
				callback();
			});
		},
		update(engine, callback) {
			engine.should_update = false;
			if (engine.worker != undefined) {
				engine.worker.terminate();
				engine.worker = undefined;
			}
			const w = parseInt(engine.settings.format[0]);
			const h = parseInt(engine.settings.format[1]);
			ensure_framebuffers(engine, w, h);
			const s = engine.saed;

			engine.settings.image = engine.view_frames.lut.attachments[0];
			engine.settings.window_tex = engine.media["saed_window_k" + K];
			engine.settings.fft_roots = engine.media["saed_fft_roots_k" + K];
			engine.settings.gabor = engine.media["saed_gabor_k" + K];
			engine.settings.u_fb_w = w;
			engine.settings.u_fb_h = h;
			engine.draw(engine.material.analysis, engine.mesh.quad, s.fbs.mrt.framebuffer, [0, 0, w, h]);

			const params_array = new Float32Array(w * h * 4);
			const tone_rgba = new Float32Array(w * h * 4);
			const tone_array = new Float32Array(w * h);
			engine.gl.bindFramebuffer(engine.gl.FRAMEBUFFER, s.fbs.mrt.framebuffer);
			engine.gl.readBuffer(engine.gl.COLOR_ATTACHMENT0);
			engine.gl.readPixels(0, 0, w, h, engine.gl.RGBA, engine.gl.FLOAT, params_array);
			engine.gl.readBuffer(engine.gl.COLOR_ATTACHMENT1);
			engine.gl.readPixels(0, 0, w, h, engine.gl.RGBA, engine.gl.FLOAT, tone_rgba);
			for (let i = 0; i < w * h; i++) {
				tone_array[i] = tone_rgba[i * 4];
			}

			engine.worker = new Worker(asset_url(engine.screen.worker), { type: "module" });
			engine.worker.postMessage({
				tone: tone_array,
				params: params_array,
				width: w,
				height: h,
				settings: {
					analysis: K,
					noise: engine.settings.noise,
				},
			}, [tone_array.buffer, params_array.buffer]);

			engine.worker.onmessage = (event) => {
				if (event.data.type == "in_progress") {
					let progress = Math.floor((event.data.progress / event.data.total) * 100);
					emitter.emit('show_progress', { progress: progress, color_id: engine.settings.color_id });
				} else if (event.data.type == "done") {
					const array = event.data.array;
					engine.delete_texture(engine.media.worker);
					engine.media.worker = twgl.createTexture(engine.gl, {
						src: array,
						format: engine.gl.RED,
						internalFormat: engine.gl.R8,
						minMag: engine.gl.NEAREST,
						flipY: false,
						width: w,
						height: h,
					});
					engine.settings.image = engine.media.worker;
					engine.draw(engine.material.blit, engine.mesh.quad, engine.view_frames.external_fb.framebuffer, [0, 0, w, h]);
					callback();
					emitter.emit('hide_progress', { color_id: engine.settings.color_id });
				} else if (event.data.type == "error") {
					console.error(event.data.message);
					emitter.emit('hide_progress', { color_id: engine.settings.color_id });
				}
			}
			emitter.emit('show_progress', { progress: 0, color_id: engine.settings.color_id });
			engine.state.screen = true;
		}
	};
});
