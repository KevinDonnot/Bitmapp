(function() {
	// SIMULATION RESOURCES ARE STORED ON THE ENGINE (engine.voronoi_gpu_sim) AND FREED BY dispose().
	const BASE_SIDE = 2000;           // SIZE OF THE REFERENCE GRID OF THE ORIGINAL SCREEN (LONG SIDE, PIXELS)

	// RENDER TARGET MADE OF ONE TEXTURE (NEAREST, NO MIPMAPS), OPTIONALLY WITH A DEPTH RENDERBUFFER
	function make_target(gl, width, height, internal_format, format, type, with_depth) {
		const texture = gl.createTexture();
		gl.bindTexture(gl.TEXTURE_2D, texture);
		gl.texImage2D(gl.TEXTURE_2D, 0, internal_format, width, height, 0, format, type, null);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.bindTexture(gl.TEXTURE_2D, null);

		const framebuffer = gl.createFramebuffer();
		gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
		gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);

		let depth = null;
		if (with_depth) {
			depth = gl.createRenderbuffer();
			gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
			gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, width, height);
			gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
			gl.bindRenderbuffer(gl.RENDERBUFFER, null);
		}

		const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
		if (status !== gl.FRAMEBUFFER_COMPLETE) {
			throw new Error("voronoi: incomplete framebuffer " + width + "x" + height + " (status " + status + ")");
		}
		return { texture, framebuffer, depth, width, height, integer: format === gl.RED_INTEGER };
	}

	function delete_target(gl, target) {
		if (!target) return;
		gl.deleteFramebuffer(target.framebuffer);
		gl.deleteTexture(target.texture);
		if (target.depth) gl.deleteRenderbuffer(target.depth);
	}

	// WAITS FOR THE GPU TO FINISH THE WORK SUBMITTED TO "target" (1-PIXEL READBACK; gl.finish() DOES NOT BLOCK IN CHROMIUM)
	function sync_target(gl, target) {
		gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer);
		if (target.integer) {
			gl.readPixels(0, 0, 1, 1, gl.RED_INTEGER, gl.UNSIGNED_INT, new Uint32Array(1));
		} else {
			gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, new Float32Array(4));
		}
	}

	return {
		slug: "voronoi",
		name: {
			"EN": "Voronoi",
			"FR": "Voronoï"
		},
		description: {
			"EN": "Iterative computation of optimal circular dot positioning using a Voronoi graph weighted by source image grayscale values",
			"FR": "Calcul itératif de l’implantation optimale de points circulaires sur un graphe de Voronoï pondéré par les gris de l’image source"
		},
		is_timebased: true,
		possible_moire: false,
		has_framebuffer: false,          // THE DOTS ARE DRAWN AT THE SIZE OF THE VIEW (process_uv), NOT IN A FIXED-SIZE FRAMEBUFFER
		framebuffer_upscale: "bicubic",
		has_custom_pipeline: true,       // update(engine, frames, callback) RETURNS THE RESULT TEXTURE
		shader: null,
		worker: null,                    // NO WORKER: EVERYTHING RUNS ON THE GPU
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
				value: 5000,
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

		///////////////////////////////////////////////////////////////////////
		// TUNING
		///////////////////////////////////////////////////////////////////////

		iterations: 100,            // NUMBER OF RELAXATION STEPS (THE worker DOES 100)
		relaxation: 1.8,            // OVER-RELAXATION (THE worker USES 1.8)
		pixels_per_cell: 24,        // MINIMUM SIZE OF THE GRID: 24 PIXELS PER VORONOI CELL ON AVERAGE
		min_side: BASE_SIDE,
		max_side: 4096,

		// ONE RELAXATION STEP PER VIEW FRAME, LIKE TURING: THE GPU QUEUE STAYS LIGHT ENOUGH FOR PAN/ZOOM DURING THE COMPUTATION.
		// 100 ITERATIONS = ~100 FRAMES (~1-2 S AT 60-120 FPS); THE PROGRESS BAR FOLLOWS sim.iteration.
		iterations_per_frame(count) {
			return 1;
		},

		point_size_limit: null,     // LARGEST DOT DIAMETER (PX) DRAWN AS A POINT: null = LIMIT OF THE GPU. A LOWER VALUE SENDS MORE DOTS TO THE TRIANGLE PASS

		start(engine, callback) {
			const gl = engine.gl;
			if (!gl.getExtension("EXT_float_blend") || !gl.getExtension("EXT_color_buffer_float")) {
				// THE CENTROIDS ARE ACCUMULATED WITH BLENDING IN A 32-BIT FLOAT TEXTURE
				console.error("voronoi: EXT_float_blend / EXT_color_buffer_float are required, use another Voronoi implementation");
			}
			engine.load_shaders({
				voronoi_gpu_init: ["shaders/rect.vert", "screens/voronoi/voronoi_gpu_init.frag"],
				voronoi_gpu_cone: ["screens/voronoi/voronoi_gpu_cone.vert", "screens/voronoi/voronoi_gpu_cone.frag"],
				voronoi_gpu_accum: ["screens/voronoi/voronoi_gpu_accum.vert", "screens/voronoi/voronoi_gpu_accum.frag"],
				voronoi_gpu_update: ["shaders/rect.vert", "screens/voronoi/voronoi_gpu_update.frag"],
				voronoi_gpu_maxmass: ["screens/voronoi/voronoi_gpu_maxmass.vert", "screens/voronoi/voronoi_gpu_maxmass.frag"],
				voronoi_gpu_viewmap: ["shaders/rect.vert", "screens/voronoi/voronoi_gpu_viewmap.frag"],
				voronoi_gpu_dots: ["screens/voronoi/voronoi_gpu_dots.vert", "screens/voronoi/voronoi_gpu_dots.frag"]
			}, () => {
				engine.state.screen = false;
				engine.should_update = true;
				engine.tick = 0;
				callback();
			});
		},

		///////////////////////////////////////////////////////////////////////
		// SIMULATION RESOURCES
		///////////////////////////////////////////////////////////////////////

		// GRID OF THE SIMULATION: SAME ASPECT RATIO AS THE PAGE, AT LEAST pixels_per_cell PIXELS PER CELL
		grid_size(engine, count) {
			const gl = engine.gl;
			// settings.format IS REFRESHED FOR EVERY SCREEN (output_format ONLY FOR FRAMEBUFFER SCREENS)
			const aspect = engine.settings.format[0] / engine.settings.format[1] || 1;
			const stretch = Math.max(aspect, 1 / aspect);
			const limit = Math.min(this.max_side, gl.getParameter(gl.MAX_TEXTURE_SIZE));
			const long_side = Math.max(this.min_side, Math.min(limit, Math.round(Math.sqrt(this.pixels_per_cell * count * stretch))));
			return aspect >= 1
				? [long_side, Math.max(1, Math.round(long_side / aspect))]
				: [Math.max(1, Math.round(long_side * aspect)), long_side];
		},

		create_sim(engine, count) {
			const gl = engine.gl;
			const [width, height] = this.grid_size(engine, count);
			const seed_tex_width = Math.min(2048, count);
			const seed_tex_height = Math.ceil(count / seed_tex_width);

			// SIDES OF THE CONE: ENOUGH TO KEEP THE DEPTH ERROR UNDER ~0.15 PIXEL AT THE AVERAGE CELL RADIUS
			const average_radius = Math.sqrt(width * height / (Math.PI * count));
			const segments = Math.max(8, Math.min(48, Math.ceil(Math.PI / Math.sqrt(0.6 / average_radius))));

			const rgba = [gl.RGBA32F, gl.RGBA, gl.FLOAT];
			const sim = {
				count, width, height, seed_tex_width, seed_tex_height,
				segments, cone_cos: Math.cos(Math.PI / segments),
				diagonal: Math.hypot(width, height),
				average_radius,
				seeds: [
					make_target(gl, seed_tex_width, seed_tex_height, ...rgba, false),
					make_target(gl, seed_tex_width, seed_tex_height, ...rgba, false)
				],
				current: 0,
				accum: make_target(gl, seed_tex_width, seed_tex_height, ...rgba, false),
				ids: make_target(gl, width, height, gl.R32UI, gl.RED_INTEGER, gl.UNSIGNED_INT, true),
				max_mass: make_target(gl, 1, 1, gl.R32F, gl.RED, gl.FLOAT, false),   // LARGEST MASS OF THE SEEDS (SEE measure_max_mass)
				view_map: make_target(gl, 1, 1, ...rgba, false),    // AFFINE MAP OF process_uv() FOR THE DOTS (ONE PASS PER DRAW)
				vao: gl.createVertexArray(),    // NO VERTEX ATTRIBUTES: THE SHADERS USE gl_VertexID / gl_InstanceID
				iteration: 0,
				done: false,
				random_salt: 0
			};
			gl.bindFramebuffer(gl.FRAMEBUFFER, null);
			return sim;
		},

		delete_sim(engine, sim) {
			if (!sim) return;
			const gl = engine.gl;
			delete_target(gl, sim.seeds[0]);
			delete_target(gl, sim.seeds[1]);
			delete_target(gl, sim.accum);
			delete_target(gl, sim.ids);
			delete_target(gl, sim.view_map);
			delete_target(gl, sim.max_mass);
			gl.deleteVertexArray(sim.vao);
		},

		// AVERAGE DARKNESS OF THE IMAGE, USED TO SIZE THE FIRST CONES. THE IMAGE IS COPIED INTO A 512 x 512 TEXTURE,
		// ITS MIPMAP CHAIN IS BUILT AND THE 1 x 1 LEVEL IS READ BACK (ONE PIXEL, ONCE PER RESTART).
		measure_mean_darkness(engine, source_texture) {
			const gl = engine.gl;
			const size = 512;
			const levels = 9;    // LEVEL 9 OF A 512 x 512 TEXTURE IS 1 x 1
			const texture = gl.createTexture();
			gl.bindTexture(gl.TEXTURE_2D, texture);
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, size, size, 0, gl.RED, gl.FLOAT, null);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST_MIPMAP_NEAREST);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
			const framebuffer = gl.createFramebuffer();
			gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
			gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);

			let mean = 0.3;   // FALLBACK IF THE MIPMAP CANNOT BE BUILT
			engine.pipeline_step("MEAN", source_texture, { framebuffer, width: size, height: size }, engine.material.blit);
			gl.getError();
			gl.bindTexture(gl.TEXTURE_2D, texture);
			gl.generateMipmap(gl.TEXTURE_2D);
			if (gl.getError() === gl.NO_ERROR) {
				gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, levels);
				if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) {
					const pixel = new Float32Array(4);
					gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, pixel);
					if (gl.getError() === gl.NO_ERROR) mean = 1 - pixel[0];
				}
			}
			gl.bindTexture(gl.TEXTURE_2D, null);
			gl.deleteFramebuffer(framebuffer);
			gl.deleteTexture(texture);
			return Math.min(1, Math.max(0.001, mean));
		},

		// FULL-SCREEN PASS OVER A TARGET (SEED / ACCUMULATION TEXTURES)
		fullscreen_pass(engine, material, target, uniforms) {
			const gl = engine.gl;
			gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer);
			gl.viewport(0, 0, target.width, target.height);
			gl.disable(gl.BLEND);
			gl.disable(gl.DEPTH_TEST);
			gl.useProgram(material.program);
			twgl.setBuffersAndAttributes(gl, material, engine.mesh.quad);
			twgl.setUniforms(material, uniforms);
			twgl.drawBufferInfo(gl, engine.mesh.quad);
		},

		///////////////////////////////////////////////////////////////////////
		// (RE)START: ALLOCATE IF NEEDED AND DRAW THE INITIAL SEEDS ON THE GPU
		///////////////////////////////////////////////////////////////////////

		start_simulation(engine, source_texture) {
			const count = Math.max(1, Math.floor(engine.settings.dot_amount));
			let sim = engine.voronoi_gpu_sim;
			const [width, height] = this.grid_size(engine, count);
			if (!sim || sim.count !== count || sim.width !== width || sim.height !== height) {
				this.delete_sim(engine, sim);
				sim = engine.voronoi_gpu_sim = this.create_sim(engine, count);
			}

			sim.iteration = 0;
			sim.done = false;
			sim.max_mass_value = null;       // MEASURED ONCE THE DIAGRAM IS FINISHED
			sim.current = 0;
			sim.random_salt = Math.random() * 1000;

			sim.mean_darkness = this.measure_mean_darkness(engine, source_texture);
			this.fullscreen_pass(engine, engine.material.voronoi_gpu_init, sim.seeds[0], {
				source_image: source_texture,
				sim_size: [sim.width, sim.height],
				seed_tex_width: sim.seed_tex_width,
				seed_count: sim.count,
				random_salt: sim.random_salt,
				mean_darkness: sim.mean_darkness
			});

			engine.tick = 1;
			engine.state.screen = false;
			engine.should_update = true;
			emitter.emit("show_progress", { progress: 0, color_id: engine.settings.color_id });
			return sim;
		},

		///////////////////////////////////////////////////////////////////////
		// ONE RELAXATION STEP = THREE GPU PASSES
		///////////////////////////////////////////////////////////////////////

		// 1. VORONOI DIAGRAM: ONE CONE PER SEED, DEPTH TEST, THE SEED INDEX IS WRITTEN IN THE ID TEXTURE
		stage_voronoi(engine, sim) {
			const gl = engine.gl;
			const material = engine.material.voronoi_gpu_cone;

			gl.bindFramebuffer(gl.FRAMEBUFFER, sim.ids.framebuffer);
			gl.viewport(0, 0, sim.width, sim.height);
			gl.disable(gl.BLEND);
			gl.disable(gl.SCISSOR_TEST);
			gl.enable(gl.DEPTH_TEST);
			gl.depthFunc(gl.LESS);
			gl.depthMask(true);
			gl.clearBufferuiv(gl.COLOR, 0, new Uint32Array([0xFFFFFFFF, 0, 0, 0]));   // NO SEED
			gl.clearBufferfv(gl.DEPTH, 0, [1.0]);

			gl.useProgram(material.program);
			twgl.setUniforms(material, {
				seeds: sim.seeds[sim.current].texture,
				seed_tex_width: sim.seed_tex_width,
				sim_size: [sim.width, sim.height],
				depth_scale: 1 / (2 * sim.diagonal),
				segments: sim.segments,
				cone_cos: sim.cone_cos
			});
			gl.bindVertexArray(sim.vao);
			gl.drawArraysInstanced(gl.TRIANGLE_FAN, 0, sim.segments + 2, sim.count);
			gl.bindVertexArray(null);
			gl.disable(gl.DEPTH_TEST);
		},

		// 2. CENTROIDS: ONE POINT PER PIXEL, ADDED (BLENDING) TO THE TEXEL OF ITS CELL
		stage_accumulate(engine, sim, source_texture) {
			const gl = engine.gl;
			const material = engine.material.voronoi_gpu_accum;

			gl.bindFramebuffer(gl.FRAMEBUFFER, sim.accum.framebuffer);
			gl.viewport(0, 0, sim.seed_tex_width, sim.seed_tex_height);
			gl.disable(gl.DEPTH_TEST);
			gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 0]);

			gl.useProgram(material.program);
			twgl.setUniforms(material, {
				cell_ids: sim.ids.texture,
				seeds: sim.seeds[sim.current].texture,
				source_image: source_texture,
				sim_size_i: [sim.width, sim.height],
				seed_tex_width: sim.seed_tex_width,
				accum_size: [sim.seed_tex_width, sim.seed_tex_height]
			});

			// RGB: SUM. ALPHA: MAX (FARTHEST PIXEL OF THE CELL).
			gl.enable(gl.BLEND);
			gl.blendEquationSeparate(gl.FUNC_ADD, gl.MAX);
			gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ONE, gl.ONE);
			gl.bindVertexArray(sim.vao);
			gl.drawArrays(gl.POINTS, 0, sim.width * sim.height);
			gl.bindVertexArray(null);
			gl.disable(gl.BLEND);
			gl.blendEquationSeparate(gl.FUNC_ADD, gl.FUNC_ADD);
			gl.blendFunc(gl.ONE, gl.ZERO);
		},

		// 3. MOVE THE SEEDS (WRITES THE OTHER SEED TEXTURE) AND SIZE THE NEXT CONES
		stage_update(engine, sim) {
			const next = 1 - sim.current;
			const long_side = Math.max(sim.width, sim.height);
			this.fullscreen_pass(engine, engine.material.voronoi_gpu_update, sim.seeds[next], {
				seeds_in: sim.seeds[sim.current].texture,
				accum: sim.accum.texture,
				seed_tex_width: sim.seed_tex_width,
				seed_count: sim.count,
				iteration: sim.iteration,
				jitter_amplitude: 10 / (sim.iteration + 1) * long_side / BASE_SIDE,
				relaxation: this.relaxation,
				min_cone_radius: 0.75 * sim.average_radius + 3,
				max_cone_radius: sim.diagonal
			});
			sim.current = next;
		},

		// timings: OPTIONAL OBJECT, FILLED WITH THE MILLISECONDS OF EACH PASS (WAITS FOR THE GPU AFTER EACH PASS)
		iterate(engine, source_texture, timings) {
			const gl = engine.gl;
			const sim = engine.voronoi_gpu_sim;
			let mark = timings ? performance.now() : 0;
			const lap = (name, target) => {
				if (!timings) return;
				sync_target(gl, target);
				const now = performance.now();
				timings[name] = (timings[name] || 0) + now - mark;
				mark = now;
			};

			this.stage_voronoi(engine, sim);
			lap("cones", sim.ids);
			this.stage_accumulate(engine, sim, source_texture);
			lap("accumulate", sim.accum);
			this.stage_update(engine, sim);
			lap("update", sim.seeds[sim.current]);

			sim.iteration++;
			if (sim.iteration >= this.iterations) {
				sim.done = true;
			}
		},

		///////////////////////////////////////////////////////////////////////
		// DISPLAY: DOTS DRAWN IN VIEW COORDINATES (process_uv)
		///////////////////////////////////////////////////////////////////////

		// LARGEST MASS OF THE SEEDS: ONE DRAW (MAX BLENDING IN A 1 x 1 TARGET) AND ONE 1-PIXEL READBACK, ONCE THE DIAGRAM IS FINISHED
		measure_max_mass(engine, sim) {
			const gl = engine.gl;
			const material = engine.material.voronoi_gpu_maxmass;
			gl.bindFramebuffer(gl.FRAMEBUFFER, sim.max_mass.framebuffer);
			gl.viewport(0, 0, 1, 1);
			gl.disable(gl.SCISSOR_TEST);
			gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 0]);
			gl.useProgram(material.program);
			twgl.setUniforms(material, { seeds: sim.seeds[sim.current].texture, seed_tex_width: sim.seed_tex_width });
			gl.enable(gl.BLEND);
			gl.blendEquation(gl.MAX);
			gl.blendFunc(gl.ONE, gl.ONE);
			gl.bindVertexArray(sim.vao);
			gl.drawArrays(gl.POINTS, 0, sim.count);
			gl.bindVertexArray(null);
			gl.disable(gl.BLEND);
			gl.blendEquation(gl.FUNC_ADD);
			gl.blendFunc(gl.ONE, gl.ZERO);
			const pixel = new Float32Array(4);
			gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, pixel);
			return pixel[0];
		},

		// CONSERVATIVE: CAN A DOT BE LARGER THAN THE POINT SIZE LIMIT IN THE CURRENT VIEW? THE LARGEST DOT HAS THE LARGEST MASS (MEASURED ONCE THE DIAGRAM
		// IS FINISHED; BEFORE THAT, ANSWER YES). THE SIZE OF THE IMAGE IN VIEW PIXELS FOLLOWS FROM THE VIEW SETTINGS (scale * size OF THE IMAGE, LIKE process_uv).
		may_have_large_dots(engine, sim, max_point_size) {
			if (!sim.done) return true;
			if (sim.max_mass_value == null) sim.max_mass_value = this.measure_max_mass(engine, sim);
			const s = engine.settings;
			const long_side_px = (sim.width >= sim.height ? s.image_width : s.image_height) * s.scale;
			const sim_long_side = Math.max(sim.width, sim.height);
			const reference_size = 2000;
			const radius = (s.size_modulation > 0.5)
				? Math.sqrt(sim.max_mass_value) * (s.size_adjust * long_side_px / (1.6 * sim_long_side))
				: Math.sqrt(100000 / Math.max(Math.floor(s.dot_amount), 1)) * 1.7 * s.size_adjust / reference_size * long_side_px;
			return 2 * (radius * 1.05 + 0.05) > max_point_size;     // 5 % OF MARGIN: THE TEST IS ONLY A SHORTCUT, NEVER A CUT
		},

		draw_dots(engine, frames) {
			const gl = engine.gl;
			const sim = engine.voronoi_gpu_sim;
			const target = frames.screen;
			const zone = engine.settings.output_zone;   // [x, y, width, height], Y FROM THE TOP OF THE CANVAS

			const material = engine.material.voronoi_gpu_dots;

			// 1 x 1 PASS: AFFINE MAP OF process_uv() (READ BY THE VERTEX SHADER OF EVERY DOT)
			this.fullscreen_pass(engine, engine.material.voronoi_gpu_viewmap, sim.view_map, engine.settings);

			// POINT SIZE LIMIT OF THE GPU (OR OF THE TEST: point_size_limit) AND ENLARGED VIEWPORT: THE CLIP VOLUME COVERS THE VIEW PLUS A MARGIN OF
			// HALF THE LARGEST POINT, SO A POINT WHOSE CENTRE IS OUTSIDE OF THE VIEW BUT WHICH TOUCHES IT IS NOT DROPPED BY THE DRIVER
			const max_point_size = Math.min(gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1], this.point_size_limit || Infinity);
			const need_triangles = this.may_have_large_dots(engine, sim, max_point_size);   // (MAY RUN A 1-PIXEL MEASURE: BEFORE THE STATE OF THIS DRAW IS SET)
			const max_viewport = gl.getParameter(gl.MAX_VIEWPORT_DIMS);
			const margin = Math.max(0, Math.min(Math.ceil(max_point_size / 2) + 2, Math.floor((Math.min(max_viewport[0], max_viewport[1]) - Math.max(target.width, target.height)) / 2)));

			gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer);
			gl.viewport(-margin, -margin, target.width + 2 * margin, target.height + 2 * margin);
			gl.disable(gl.DEPTH_TEST);
			gl.disable(gl.BLEND);

			// OUTSIDE OF THE OUTPUT ZONE: outside_zone_value (-1). INSIDE: WHITE PAPER.
			gl.disable(gl.SCISSOR_TEST);
			gl.clearBufferfv(gl.COLOR, 0, [-1, 0, 0, 0]);
			gl.enable(gl.SCISSOR_TEST);
			gl.scissor(zone[0], target.height - zone[1] - zone[3], zone[2], zone[3]);
			gl.clearBufferfv(gl.COLOR, 0, [1, 0, 0, 0]);

			gl.useProgram(material.program);
			twgl.setUniforms(material, engine.settings);   // canvas_*, input_origin, output_zone, scale, image_*, dot_amount, size_*
			twgl.setUniforms(material, {
				seeds: sim.seeds[sim.current].texture,
				view_map: sim.view_map.texture,
				seed_tex_width: sim.seed_tex_width,
				sim_size: [sim.width, sim.height],
				max_point_size: max_point_size,
				viewport_margin: margin
			});

			// HYBRID: POINTS (1 VERTEX PER DOT) FOR EVERY DOT THAT FITS THE POINT SIZE LIMIT, NON-INSTANCED TRIANGLES (3 VERTICES PER DOT) FOR
			// THE LARGER ONES. THE VERTEX SHADER CULLS THE DOTS OF THE OTHER PASS, SO THE TRIANGLE PASS IS ONLY DRAWN WHEN A DOT MAY BE TOO LARGE.
			gl.bindVertexArray(sim.vao);
			twgl.setUniforms(material, { pass_mode: 0 });
			gl.drawArrays(gl.POINTS, 0, sim.count);
			if (need_triangles) {
				twgl.setUniforms(material, { pass_mode: 1 });
				gl.drawArrays(gl.TRIANGLES, 0, 3 * sim.count);
			}
			gl.bindVertexArray(null);
			gl.viewport(0, 0, target.width, target.height);
			gl.disable(gl.SCISSOR_TEST);
		},

		///////////////////////////////////////////////////////////////////////
		// CALLED BY THE ENGINE FOR EACH VIEW UPDATE (frames = view_frames) OR EXPORT (frames = render_frames)
		///////////////////////////////////////////////////////////////////////

		update(engine, frames, callback) {
			const source_texture = frames.lut.attachments[0];

			// EXPORT (get_result_as_array): REUSE THE CURRENT DIAGRAM — NO RESTART, NO ITERATION, ONLY THE DOTS PASS
			if (frames === engine.render_frames) {
				if (!engine.voronoi_gpu_sim) {
					this.start_simulation(engine, source_texture);
				}
				this.draw_dots(engine, frames);
				callback(frames.screen.attachments[0]);
				return;
			}

			// A CHANGED SETTING OR IMAGE SETS engine.tick TO 0: RESTART THE DIAGRAM
			if (engine.tick == 0 || !engine.voronoi_gpu_sim) {
				this.start_simulation(engine, source_texture);
			}

			const sim = engine.voronoi_gpu_sim;
			if (!sim.done) {
				// THE VIEW COMPUTES ONE ITERATION PER FRAME (iterations_per_frame)
				for (let i = 0; i < this.iterations_per_frame(sim.count) && !sim.done; i++) {
					this.iterate(engine, source_texture);
				}
				if (sim.done) {
					engine.state.screen = true;
					engine.should_update = false;
					emitter.emit("hide_progress", { color_id: engine.settings.color_id });
				} else {
					emitter.emit("show_progress", { progress: sim.iteration, color_id: engine.settings.color_id });
				}
			}

			// PAN / ZOOM ONLY REDRAW THE DOTS, THE DIAGRAM IS INDEPENDENT FROM THE VIEW
			this.draw_dots(engine, frames);
			callback(frames.screen.attachments[0]);
		},

		///////////////////////////////////////////////////////////////////////
		// FREE THE GPU RESOURCES (CALLED BY THE ENGINE WHEN THE SCREEN IS REPLACED OR THE ENGINE DISPOSED)
		///////////////////////////////////////////////////////////////////////

		dispose(engine) {
			this.delete_sim(engine, engine.voronoi_gpu_sim);
			engine.voronoi_gpu_sim = undefined;
		},

		///////////////////////////////////////////////////////////////////////
		// DEBUG / TEST HELPERS (READBACKS, NOT USED BY THE RENDERING)
		///////////////////////////////////////////////////////////////////////

		read_seeds(engine) {
			const gl = engine.gl;
			const sim = engine.voronoi_gpu_sim;
			const out = new Float32Array(sim.seed_tex_width * sim.seed_tex_height * 4);
			gl.bindFramebuffer(gl.FRAMEBUFFER, sim.seeds[sim.current].framebuffer);
			gl.readPixels(0, 0, sim.seed_tex_width, sim.seed_tex_height, gl.RGBA, gl.FLOAT, out);
			return out;
		},

		read_ids(engine) {
			const gl = engine.gl;
			const sim = engine.voronoi_gpu_sim;
			const out = new Uint32Array(sim.width * sim.height);
			gl.bindFramebuffer(gl.FRAMEBUFFER, sim.ids.framebuffer);
			gl.readPixels(0, 0, sim.width, sim.height, gl.RED_INTEGER, gl.UNSIGNED_INT, out);
			return out;
		}
	};
})
