<template>
	<!-- INIT VIEWPORT -->
	<div id="viewport">
		<div id="loading" class="button" v-if="loading">
			{{ translations.COMPUTING[language] }} <span>{{ loading }}</span>%
		</div>
		<!-- MAIN PREVIEW -->

		<div id="panzoom_container">
			<img id="panzoom_image" />
		</div>

		<canvas
			id="preview"
			:class="[skeleton == true ? 'skeleton' : '', hide_during_resize == false ? '' : 'hide_during_resize']"
		></canvas>

		<!-- RULER -->
		<ruler
			ref="ruler"
			:origin="ruler.origin"
			:image_w="ruler.image_w"
			:format_x="ruler.format_x"
			:scale="ruler.scale"
		></ruler>
	</div>
</template>

<script>
import click_button from "./ui_elements/click_button.vue";
import ruler from "./ui_elements/ruler.vue";


export default {
	components: {
		click_button,
		ruler,
	},
	data() {
		return {
			skeleton:skeleton,
			translations: translations,
			language: language,
			input_origin: [0, 0, 0, 0],
			loading: false,
			channel_progress: {},
			initial_scale: 1,
			ruler: {
				origin: 0,
				image_w: 0,
				format_x: 0,
				scale: 1,
			},
			view_preview: undefined,
			animation_frame: undefined,
			panzoom: undefined,
			mouse_wheel_event: undefined,
			panzoom_event: undefined,
			hide_during_resize: false
		};
	},
	unmounted: function () {
		emitter.emit("stop_loop");
		if (this.sidebar_resize_handler) {
			emitter.off("sidebar_toggled", this.sidebar_resize_handler);
		}
	},

	mounted: function () {
		////////////////////////////////////////////////////////////////////////////////////////////////////////////
		// VIEW READY : IMAGE AND SCREEN LOADED
		emitter.on("init_view", (trigger) => {
			emitter.emit("stop_loop");
			this.loading = false;
			this.channel_progress = {};
			this.init_panzoom(trigger);
			this.init_engines();
		});

		emitter.on("change_screen", (trigger) => {
			emitter.emit("stop_loop");
			this.loading = false;
			this.channel_progress = {};
			this.init_engines();
		});

		emitter.on("stop_loop", (trigger) => {
			cancelAnimationFrame(this.animation_frame);
		});

		emitter.on("restart_loop", (trigger) => {
			cancelAnimationFrame(this.animation_frame);
			this.loop_update();
		});

		// ENGINEVIEW CREATES THE SINGLE REAL WEBGL2 CONTEXT. ALL ENGINES
		// MUST THEN RECEIVE EXACTLY THIS SAME CONTEXT.
		this.view_preview = new EngineView(
			document.getElementById("preview"),
			this.get_color_count(),
			() => {},
		);

		////////////////////////////////////////////////////////////////////////////////////////////////////////////
		// UPDATE SETTINGS
		emitter.on("update_settings", (trigger) => {
			this.channel_progress = {};

			// CHECK IF WE NEED TO UPDATE LUT
			if (trigger.indexOf("format") != -1) {
				for (let engine of settings.global.engines) {
					engine.settings.format = [settings.global.format_x, settings.global.format_y]
					if (engine.screen && engine.screen.has_framebuffer) {
						engine.settings.output_format = [settings.global.format_x, settings.global.format_y];
					}
				}
			}

			if (trigger.indexOf("levels_") != -1 ||  trigger.indexOf("all") != -1) {
				emitter.emit("update_lut");
				for (let engine of settings.global.engines) {
					engine.set_lut(settings.global.levels_lut);
				}
			}

			// UPDATE SCREEN SETTINGS IN ANY CASE
			for (let engine of settings.global.engines) {
				engine.screen.settings = settings.screen.settings;
			}

			for (let [key, setting] of Object.entries(settings.screen.settings)) {
				let value = setting.process_to_uniform(setting.value);
				for (let engine of settings.global.engines) {
					engine.set_setting(setting.uniform, value);
				}
			}

			if (settings.screen.has_framebuffer) {
				for (let engine of settings.global.engines) {
					engine.should_update = true;
				}
			} 

			
		});

		emitter.on("show_progress", (trigger) => {
			this.channel_progress[trigger.color_id] = trigger.progress;
			let total = 0;
			for (let engine of settings.global.engines) {
				total += this.channel_progress[engine.settings.color_id] || 0;
			}
			this.loading = Math.round(total / (settings.global.engines.length || 1));
		});

		emitter.on("hide_progress", (trigger) => {
			if (trigger && trigger.color_id !== undefined) {
				this.channel_progress[trigger.color_id] = 100;
				let all_done = settings.global.engines.length > 0;
				for (let engine of settings.global.engines) {
					if ((this.channel_progress[engine.settings.color_id] || 0) < 100) {
						all_done = false;
						break;
					}
				}
				if (!all_done) return;
			}
			this.loading = false;
			this.channel_progress = {};
			emitter.emit("automate_image_has_calculated");
		});

		emitter.on("clear_engines", (trigger) => {
			this.clear_engines();
		});

		////////////////////////////////////////////////////////////////////////////////////////////////////////////
		// RESIZE EVENT
		function debounce(before_function, after_function, time) {
			let timer;
			return function (event) {
				before_function();
				if (timer) clearTimeout(timer);
				timer = setTimeout(after_function, time, event);
			};
		}

		window.addEventListener("resize", debounce(this.before_resize, this.after_resize, 300),
		);

		this.sidebar_resize_handler = debounce(this.before_resize, this.after_resize, 300);
		emitter.on("sidebar_toggled", this.sidebar_resize_handler);

		////////////////////////////
		// LOAD ALL SCREENS BASIC DATA

	},

	computed: function () {},
	watch: {},
	methods: {

		get_color_count: function () {
			if (settings.global.color_mode == "sRGB") return 3;
			if (settings.global.color_mode == "CMYK") return 4;
			return 1;
		},

		//////////////////////////////////////////
		init_panzoom: function (source) {
			let viewport = document.getElementById("viewport");
			let image = document.getElementById("panzoom_image");
			let ruler = document.getElementById("ruler");
			this.panzoom_image = image;
			this.panzoom_viewport = viewport;

			// GET MAXIMUM INITIAL IMAGE SIZE
			let ini_margins = 100;
			let max_w = viewport.offsetWidth - ini_margins * 2;
			let max_h =
				viewport.offsetHeight - ini_margins * 2 - ruler.offsetHeight;

			if (max_w / settings.image.ratio < max_h) {
				image.width = max_w;
				image.height = max_w / settings.image.ratio;
			} else {
				image.width = max_h * settings.image.ratio;
				image.height = max_h;
			}

			// STORE INITIAL VIEW SCALE WITH SCALE = 1
			settings.global.view_scale = [
				image.width / settings.global.definition_x,
				image.height / settings.global.definition_y,
			];

			if (this.panzoom == undefined) {
				// GET OPTIMAL MARGINS
				this.panzoom = Panzoom(image, {
					canvas: false,
					startScale: 1,
					startX: viewport.offsetWidth / 2 - image.width / 2,
					startY:
						(viewport.offsetHeight - ruler.offsetHeight) / 2 -
						image.height / 2,
					maxScale: 100,
					minScale: 0.3,
				});

				// REINIT EVENTS FOR WHEEL AND ZOOM
				viewport.removeEventListener("wheel", this.mouse_wheel_event);
				this.mouse_wheel_event = viewport.addEventListener(
					"wheel",
					this.panzoom.zoomWithWheel,
				);

				image.removeEventListener("panzoomchange", this.panzoom_event);
				this.panzoom_event = image.addEventListener(
					"panzoomchange",
					(event) => this.update_panzoom(),
				);
			} else {
				this.panzoom.reset();
				this.panzoom.pan(
					viewport.offsetWidth / 2 - image.width / 2,
					(viewport.offsetHeight - ruler.offsetHeight) / 2 -
						image.height / 2,
				);
				this.panzoom.zoom(1, { animate: false });
			}
		},

		//////////////////////////////////////////
		init_engines: function () {
			let canvas = document.createElement("canvas");
			canvas.width = this.view_preview.width;
			canvas.height = this.view_preview.height;

			//  CREATE ONE ENGINE FOR EACH CHANNEL IF EMPTY
			if (settings.global.engines.length <= 0) {
				let color_count = this.get_color_count();

				// CREATE ALL
				let engines_ready = 0;
				for (var i = 0; i < color_count; i++) {
					//var index = i;

					let index = settings.global.engines.push(
						new Engine(canvas, i, color_count, () => {
							let engine = settings.global.engines[index - 1];
							let channel_data = settings.image.image_data[index - 1];

							engine.should_update = false;
							engine.load_source_image(
								channel_data,
								settings.image.source_width,
								settings.image.source_height,
								() => {
									engines_ready++;
									if (engines_ready == color_count) {
										this.activate_webgl();
									}
								},
							);
						}, this.view_preview.gl),
					);
				}
			} else {
				// IF ALREADY CREATED, UPDATE ALL SIZES
				let preview_w = $("#preview").width();
				let preview_h = $("#preview").height();

				for (let engine of settings.global.engines) {
					if (engine.worker != undefined) {
						engine.worker.terminate();
					}

					engine.canvas.width = preview_w;
					engine.canvas.height = preview_h;
					engine.settings.canvas_width = preview_w;
					engine.settings.canvas_height = preview_h;
					engine.settings.image_width =
						settings.global.definition_x *
						settings.global.view_scale[0];
					engine.settings.image_height =
						settings.global.definition_y *
						settings.global.view_scale[1];
				}
				this.activate_webgl();
			}
		},

		activate_webgl: function () {
			let engines_ready = 0;
			for (let engine of settings.global.engines) {

				engine.set_lut(settings.global.levels_lut);
				engine.set_screen(
					settings.screen,
					settings.global.format_x,
					settings.global.format_y,
					() => {
						engines_ready++;
						if (engines_ready == settings.global.engines.length) {
							//this.init_panzoom()
							emitter.emit("update_settings", " ");

							// START CONTINUOUS UPDATE LOOP
							cancelAnimationFrame(this.animation_frame);
							settings.screen.loaded = true;
							for (const engine of settings.global.engines) {
								engine.should_update = true;
							}
							this.hide_during_resize = false;
							this.loop_update();

							emitter.emit("automate_apply_settings");

						}
					},
				);
			}
		},

		update_panzoom: function () {
			// IMAGE DIMENSIONS
			let width = this.panzoom_image.width;
			let height = this.panzoom_image.height;
			let viewport_h = settings.global.engines[0].settings.canvas_height;
			let viewport_w = settings.global.engines[0].settings.canvas_width;
			let scale = this.panzoom.getScale();
			let pan = this.panzoom.getPan();

			let x = pan.x * scale + (width - width * scale) / 2;
			let y = pan.y * scale + (height - height * scale) / 2;

			////////// SOURCE IMAGE DATA CALCULATION FOR PANZOOM
			let image_process_w = (viewport_w - x) / scale;
			let image_process_x = 0;

			if (x < 0) {
				image_process_w += x / scale;
				image_process_x = -x / scale;
			}

			let image_process_h = (viewport_h - y) / scale;
			let image_process_y = 0;

			if (y < 0) {
				image_process_h += y / scale;
				image_process_y = -y / scale;
			}

			//this.input_origin = [image_process_x, image_process_y, image_process_w, image_process_h];
			this.input_origin = [image_process_x, image_process_y];

			this.ruler = {
				origin: x,
				image_w: this.panzoom_image.width,
				format_x: settings.global.format_x,
				scale: scale,
			};

			//////////// OUTPUT AREA CALCULATION
			let sortie_w = width * scale;
			let sortie_h = height * scale;

			if (x < 0) {
				sortie_w += x;
				x = 0;
			}

			if (x + sortie_w > viewport_w) {
				//sortie_w = viewport_w - x;
			}

			if (y < 0) {
				sortie_h += y;
				y = 0;
			}

			if (y + sortie_h > viewport_h) {
				sortie_h = viewport_h - y;
			}

			this.output_zone = [x, y, sortie_w, sortie_h];
			this.scale = scale;
		},

		loop_update: function () {
			let results = new Array(settings.global.engines.length);
			for (var i = 0; i < settings.global.engines.length; i++) {
				let engine = settings.global.engines[i];
				engine.update_engine("VIEW", this.input_origin, this.output_zone, this.scale, 0,function () {},);
				results[i] = engine.get_result();
			}

			this.view_preview.update(results, this.input_origin, this.output_zone, this.scale);
			this.animation_frame = requestAnimationFrame(this.loop_update);
		},

		before_resize: function () {
			cancelAnimationFrame(this.animation_frame);
			this.hide_during_resize = true;
		},

		after_resize: function () {
			if (this.view_preview != undefined) {
				this.view_preview.dispose();
			}
			this.view_preview = new EngineView(
				document.getElementById("preview"),
				this.get_color_count(),
				() => {},
			);
			if (settings.global.engines.length > 0) {
				emitter.emit("init_view", "resize");
			} 
			emitter.emit("window_resized", "resize");
		},

		//////////////////////////////////////////
		clear_engines: function () {
			for (let engine of settings.global.engines) {
				engine.dispose();
			}
			settings.global.engines = [];
			settings.global.engines.length = 0;
		},
	},
};
</script>

<style scoped>
/*VIEWPORT*/
#viewport {
	position: absolute;
	left: var(--sidebar_left_offset);
	right: var(--sidebar_right_offset);
	top: var(--menu_bar_height);
	bottom: 0;
	background-color: var(--viewport_background);
	z-index: 0;
	transition: left var(--sidebar_transition), right var(--sidebar_transition);
	/* opacity: 0.5; */
	text-align: center;
}

#panzoom_container {
	position: absolute;
	top: 0;
	left: 0;
	right: 0;
	bottom: var(--gui_base_height);
	background-color: var(--viewport_background);
	/* opacity: 0.5; */
	opacity: 0;
	z-index: 3;
}

#panzoom_image {
	position: absolute;
	left: 0;
	top: 0;
}

#loading {
	position: relative;
	display: inline-block;
	z-index: 999;
	top: 50%;
	text-align: center;
	pointer-events: none;
	background-color: var(--light_green);
	
	/*

	font-size: --small_text_size;
	line-height: --small_text_lh;*/
}

#loading > span {
	font-variant-numeric: tabular-nums;
	margin-right:0.1rem;
}

#preview {
	position: absolute;
	left: 0;
	width: 100%;
	height: 100%;
	z-index: 1;
	pointer-events: none;
}

svg circle {
	fill: transparent;
	stroke-width: 1px;
	stroke: var(--light_grey);
}

canvas.hide_during_resize {
	visibility: hidden;
}

.skeleton {
	opacity: 0;
}
/*.show_image {
	opacity: 1 !important;
}*/

/*#debug {
	position: absolute;
	display: inline-block;
	z-index: 10;
	font-size: 20px;
	left: 10%;
	top: 10%;
	cursor: default;
	color: white;
	background-color: black;
	padding: 10px;
	text-align: center;
}*/
</style>
