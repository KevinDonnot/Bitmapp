<template>
	<!-- RIGHT SIDEBAR -->
	<div id="toolbar" :class="['sidebar_right', skeleton ? 'skeleton' : '', collapsed ? 'collapsed' : '']">
		<div v-if="collapsed" class="sidebar_expand_hit right" :class="{ hovered: expand_hit_hovered }" @click="expand_sidebar" @mouseenter="set_expand_hit_hover(true)" @mouseleave="set_expand_hit_hover(false)"></div>
		<div class="sidebar_right_settings" :class="{ has_channel_group: color_count > 1 }">

			<!-- //////////////// -->
			<!-- //////////////// -->
			<!-- IMAGE -->
			<div class="settings_title">{{ translations.IMAGE[language] }}</div>

			<!-- PHYSICAL SIZE  -->
			<div class="field format">
				<div class="global_label">{{ translations.SIZE[language] }}</div>
				<div class="numbers_blocs">
					<div class="numbers_bloc">
						<label>{{ translations.WIDTH[language] }}</label>
						<number id="format_x" :value="global_settings.format_x" min_value="1" max_value="999999" @change_value="set_format('format_x',$event); update_local_settings('format');">
						</number>
						<div class="unit">mm</div>
					</div>

					<div class="numbers_bloc">
						<label>{{ translations.HEIGHT[language] }}</label>
						<number id="format_y" :value="global_settings.format_y" min_value="1" max_value="999999" @change_value="set_format('format_y',$event); update_local_settings('format');">
						</number>
						<div class="unit">mm</div>
					</div>
				</div>
			</div>

			<!-- COLOR AND CONVERSIONS -->
			<radio id="color_mode" :key="global_settings.color_mode" class="color_mode" :label="translations.COLOR[language]" :all_values="[
				{ 
					mode: 'CMYK',
					label: translations.CMYK,
					label_sup: function() {
						if (image.initial_mode != 'CMYK') {
							return '('+translations.CONVERTED[language]+')';
						}
					}
				},
				{
					mode: 'sRGB',
					label: translations.RGB,
					label_sup: function() {
						//console.log(image);
						if (image.initial_mode != 'sRGB') {
							return '('+translations.CONVERTED[language]+')';
						}
					}
				},
				{
					mode: 'Gray',
					label: translations.GRAYSCALE,
					label_sup: function() {
						if (image.initial_mode != 'Gray') {
							return '('+translations.CONVERTED[language]+')';
						}
					}
				}
			]" :current_value="global_settings.color_mode" 	black="true" @change_value="convert_image($event);">
			</radio>

			<channel_selector
				v-if="color_count > 1"
				id="visible_channels"
				:label="translations.CHANNELS[language]"
				:channels="channel_options"
				black="true"
				@change_value="global_settings.visible_channels = $event"
			></channel_selector>



			<!-- //////////////// -->
			<!-- //////////////// -->
			<!-- LEVELS -->
			<div class="settings_title">{{ translations.LEVELS[language] }}</div>

			<div class="histograms">
				<histogram></histogram>
				<slider
					id="levels_black"
					:label="translations.BLACK_INPUT[language]"
					:value="global_settings.levels_black"
					:key="update_key"
					min_value="0"
					max_value="128"
					step="1"
					unit="false"
					@change_value="
						{
							global_settings.levels_black = $event;
							update_local_settings('levels_black');
						}
					"
				></slider>
				<slider
					id="levels_white"
					:label="translations.WHITE_INPUT[language]"
					:value="global_settings.levels_white"
					:key="update_key"
					min_value="128"
					max_value="255"
					step="1"
					unit="false"
					@change_value="
						{
							global_settings.levels_white = $event;
							update_local_settings('levels_white');
						}
					"
				></slider>
				<slider
					id="levels_grey"
					:label="translations.MIDTONES[language]"
					:value="global_settings.levels_grey"
					:key="update_key"
					min_value="0"
					max_value="255"
					step="1"
					unit="false"
					@change_value="
						{
							global_settings.levels_grey = $event;
							update_local_settings('levels_grey');
						}
					"
				></slider>
				<slider
					id="levels_black_offset"
					:label="translations.BLACK_OFFSET[language]"
					:value="global_settings.levels_black_offset"
					min_value="0"
					max_value="128"
					step="1"
					unit="false"
					@change_value="
						{
							global_settings.levels_black_offset = $event;
							update_local_settings('levels_black_offset');
						}
					"
				></slider>
				<slider
					id="levels_white_offset"
					:label="translations.WHITE_OFFSET[language]"
					:value="global_settings.levels_white_offset"
					:key="update_key"
					min_value="0"
					max_value="128"
					step="1"
					unit="false"
					@change_value="
						{
							global_settings.levels_white_offset = $event;
							update_local_settings('levels_white_offset');
						}
					"
				></slider>
			</div>

			<!-- //////////////// -->
			<!-- //////////////// -->
			<!-- SCREEN DYNAMIC SETTINGS -->
			<div class="settings_title">
				<template v-if="screen.name">
					{{ translations.ALGORITHM[language] }} → {{ screen.name[language].toUpperCase() }}
				</template>
			</div>
			<div class="screen_settings">
				<template
					v-if="!skeleton"
					v-for="screen_setting in screen.settings"
					:key="screen.slug+'_'+screen_setting.slug"
				>
					<template
						v-if="
							screen_setting.color_mode == undefined ||
							screen_setting.color_mode ==
								global_settings.color_mode
						"
					>
						<slider
							v-if="screen_setting.type == 'slider'"
							:id="'screen_' + screen.slug + '_' + screen_setting.slug"
							:label="screen_setting.label[language]"
							:value="screen_setting.value"
							:min_value="screen_setting.min"
							:max_value="get_screen_setting_max(screen_setting)"
							:step="screen_setting.step"
							:unit="screen_setting.unit"
							:key="update_key"
							@change_value="
								{
									screen_setting.value = $event;
									update_local_settings(
										'screen / ' + screen_setting.slug,
									);
								}
							"
						>
						</slider>

						<checkbox
							v-if="screen_setting.type == 'checkbox'"
							:id="'screen_' + screen_setting.slug"
							:label="screen_setting.label[language]"
							:value="screen_setting.value"
							:black="true"
							:text_feedback="true"
							:key="update_key"
							@change_value="
								{
									screen_setting.value = $event;
									update_local_settings(
										'screen / checkbox / ' +
											screen_setting.slug,
									);
								}
							"
						>
						</checkbox>

						<radio
							v-if="screen_setting.type == 'radio'"
							:id="'screen_' + screen_setting.slug"
							:label="screen_setting.label[language]"
							:all_values="screen_setting.all_values"
							:current_value="screen_setting.value"
							:black="true"
							:key="update_key"
							@change_value="
								{
									screen_setting.value = $event;
									update_local_settings(
										'screen / radio / ' +
											screen_setting.slug,
									);
								}
							"
						>
						</radio>

						<!-- SPECIFIC CASE FOR CUSTOM PATTERN SELECTOR (MACPAINT) -->
						<pattern_selector
							v-if="screen_setting.type == 'pattern_selector'"
							:id="'screen_' + screen_setting.slug"
							:label="screen_setting.label[language]"
							:value="screen_setting.value"
							:black="true"
							:key="update_key"
							@change_value="
								{
									screen_setting.value = $event;
									update_local_settings(
										'screen / pattern_selector / ' +
											screen_setting.slug,
									);
								}
							"
						>
						</pattern_selector>

						<!-- SPECIFIC CASE FOR CUSTOM PATTERN UPLOADER -->
						<pattern_uploader
							v-if="
								screen_setting.slug == 'custom_patterns' &&
								screen_setting.value == 1
							"
							:id="'screen_' + screen_setting.slug"
							:label="screen_setting.label[language]"
							:value="screen_setting.value"
							:black="true"
							:custom_pattern_set="screen_setting.all_values[1].custom_pattern_set"
							:key="update_key"
						>
						</pattern_uploader>
					</template>
				</template>
				<template v-else>
					<div class="field empty_field"></div>
					<div class="field empty_field"></div>
					<div class="field empty_field"></div>
					<div class="field empty_field"></div>
					<div class="field empty_field"></div>
					<div class="field empty_field"></div>
				</template>
			</div>

			<!-- //////////////// -->
			<!-- //////////////// -->
			<!-- BOTTOM ACTIONS FOR EXPORT -->
			<div class="sidebar_bottom">
				<click_button
					id="save"
					:text="translations.SAVE_IMAGE[language]"
					black="false"
					action="show_export_panel"
				></click_button>
			</div>
		</div>
	</div>
</template>

<script>
import radio from "./ui_elements/radio.vue";
import pattern_selector from "./ui_elements/pattern_selector.vue";
import pattern_uploader from "./ui_elements/pattern_uploader.vue";
import click_button from "./ui_elements/click_button.vue";
import number from "./ui_elements/number.vue";
import slider from "./ui_elements/slider.vue";
import checkbox from "./ui_elements/checkbox.vue";
import channel_selector from "./ui_elements/channel_selector.vue";
import histogram from "./ui_elements/histogram.vue";

export default {
	components: {
		radio,
		pattern_selector,
		pattern_uploader,
		click_button,
		number,
		slider,
		checkbox,
		channel_selector,
		histogram,
	},
	data() {
		return {
			skeleton:skeleton,
			translations: translations,
			language: language,
			global_settings: settings.global,
			screen: settings.screen,
			image: settings.image,
			update_key:0,
			collapsed: false,
			expand_hit_hovered: false

		};
	},

	
	computed: {
		color_count: function () {
			this.update_key;
			if (this.global_settings.color_mode == "sRGB") return 3;
			if (this.global_settings.color_mode == "CMYK") return 4;
			return 1;
		},
		channel_options: function () {
			this.update_key;
			const mode = this.global_settings.color_mode;
			const keys = mode == "CMYK" ? ["CYAN", "MAGENTA", "YELLOW", "BLACK"] : mode == "sRGB" ? ["RED", "GREEN", "BLUE"] : [];
			const visible = this.global_settings.visible_channels || [];
			return keys.map((key, index) => ({
				label: translations[key][this.language],
				visible: visible.length ? visible[index] !== false : true,
			}));
		},
	},
	mounted: function () {
		emitter.on("sidebar_hover", (data) => {
			if (data.side == "right") {
				this.expand_hit_hovered = data.active;
			}
		});

		emitter.on("load_screen", (data) => {

			let screen_slug = data.slug;
			let view_init = data.view_init;

			let screen_url = "./screens/" + screen_slug + "/";
			settings.global.current_screen = screen_slug;
			
			
			$.getMultiScripts([screen_slug + ".js"], screen_url).done(
				(...results) => {
					let screen_params = eval(results[0][0])();
					let settings_new = screen_params.settings;
					let settings_old = this.screen.settings;

					let screen_params_merged = this.merge_settings(screen_params,	settings_old);
					this.screen = screen_params_merged;
					settings.screen = screen_params_merged;
					this.refresh_screen_setting_bounds();

					this.update_key++;
					this.$forceUpdate();

					if (view_init == true) {
						emitter.emit("init_view", "toolbar");
					} else {
						emitter.emit("change_screen", "toolbar");
					}

					
				}

			);
		});

		// IMPORT SETTINGS: ORCHESTRATES COLOR_MODE CONVERSION / SCREEN LOADING
		emitter.on("apply_imported_settings", (data) => {
			this.apply_imported_settings(data);
		});

		emitter.on("automate_apply_settings", () => {
			const clamped = this.refresh_screen_setting_bounds();
			this.update_key++;
			if (clamped) {
				emitter.emit("update_settings", "screen / ruling / ruling");
			}
		});

		// CONVERTS THE SOURCE IMAGE TO ANOTHER COLOR MODE (USED BY SETTINGS IMPORT)
		emitter.on("convert_color_mode", (target) => {
			this.convert_image(target);
		});
	},

	methods: {
		toggle_sidebar: function() {
			this.collapsed = !this.collapsed;
			document.documentElement.classList.toggle("sidebar_right_collapsed", this.collapsed);
			emitter.emit("sidebar_state", { side: "right", collapsed: this.collapsed });
			emitter.emit("sidebar_hover", { side: "right", active: false });
			this.$nextTick(() => {
				emitter.emit("sidebar_toggled");
			});
		},

		expand_sidebar: function() {
			if (this.collapsed) {
				this.toggle_sidebar();
			}
		},

		set_expand_hit_hover: function(active) {
			this.expand_hit_hovered = active;
			emitter.emit("sidebar_hover", { side: "right", active: active });
		},

		get_screen_setting_max: function(screen_setting) {
			if (this.screen && this.screen.slug == "turing" && screen_setting.slug == "ruling" && typeof this.screen.max_ruling == "function") {
				const engine = this.global_settings.engines && this.global_settings.engines[0];
				const texture_size = engine && engine.limit ? engine.limit.texture_size : null;
				if (!texture_size) {
					return screen_setting.max;
				}
				const output_format = [parseFloat(this.global_settings.format_x), parseFloat(this.global_settings.format_y)];
				const max = this.screen.max_ruling(output_format, texture_size);
				return Math.min(parseFloat(screen_setting.max), parseFloat(max));
			}
			return screen_setting.max;
		},

		refresh_screen_setting_bounds: function() {
			if (!this.screen || this.screen.slug != "turing") return false;
			const ruling = (this.screen.settings || []).find((setting) => setting.slug == "ruling");
			if (!ruling) return false;
			const max = parseFloat(this.get_screen_setting_max(ruling));
			const value = parseFloat(ruling.value);
			if (value > max) {
				ruling.value = max;
				return true;
			}
			return false;
		},

		update_local_settings: function (trigger) {
			// UPDATE GLOBAL VARIABLES FOR SCREEN AND LEVELS
			settings.screen = this.screen;
			if (trigger.slice(0,6) == "levels") {
				settings.global[trigger] = this.global_settings[trigger];
			}

			if (trigger == "color_mode") {
				this.color_mode = settings.global.color_mode;
			}
			this.refresh_screen_setting_bounds();
			this._.parent.refs.views.update_panzoom();
			// UPDATE PANZOOM
			emitter.emit("update_settings", trigger);
		},

		set_format: function(trigger_orientation, input) {
			let value = parseFloat(input);
			if (trigger_orientation == "format_x") {
				this.global_settings.format_x = parseFloat(value.toFixed(2));
				this.global_settings.format_y = parseFloat((value / this.image.ratio).toFixed(2));
			} else {
				this.global_settings.format_x = parseFloat((value * this.image.ratio).toFixed(2));
				this.global_settings.format_y = parseFloat(value.toFixed(2));
			}

			settings.global.format_x = this.global_settings.format_x;
			settings.global.format_y = this.global_settings.format_y;
		},

		merge_settings: function (screen_params, settings_old) {
			let settings_new = screen_params.settings;

			if (settings_old != undefined) {
				for (let i = 0; i < settings_new.length; i++) {
					for (let j = 0; j < settings_old.length; j++) {
						if (settings_new[i].slug == settings_old[j].slug) {
							if (settings_new[i].warning_large != true) {
								let new_value = settings_new[i].value;
								let old_value = settings_old[j].value;

								// IF OLD VALUE IS OUT OF NEW BOUNDS, FALL BACK TO EXTREME ALLOWED VALUES
								settings_new[i].value = old_value;

								// MIN
								if (old_value < settings_new[i].min) {
									settings_new[i].value = settings_new[i].min;
								}
								// MAX
								if (old_value > settings_new[i].max) {
									settings_new[i].value = settings_new[i].max;
								}

								// SPECIAL CASE FOR CUSTOM PATTERN PERMUTATION
								if (screen_params.slug == "permutation" && settings_new[i].slug == "custom_patterns") {
									settings_new[i].value = 0;
								}

							} else {
								// WARNING TODO
							}
						}
					}
				}

				
			}

			screen_params.settings = settings_new;
			return screen_params;
		},

		// APPLY IMPORTED SETTINGS (JSON VALIDATED BY MENUBAR.VUE).
		// ORCHESTRATES: COLOR_MODE CONVERSION IF NEEDED → SCREEN LOADING IF NEEDED
		// → APPLY VALUES → UPDATE_SETTINGS "ALL".
		apply_imported_settings: function (data) {
			this._import_data = data;
			this._import_next_step();
		},

		_import_next_step: function () {
			const data = this._import_data;
			if (!data) return;

			// REGISTERS A ONE-SHOT CALLBACK ON AN EMITTER EVENT
			const once = (event, cb) => {
				const handler = () => {
					emitter.off(event, handler);
					cb();
				};
				emitter.on(event, handler);
			};

			// STEP 1: COLOR MODE CONVERSION IF DIFFERENT (FULL RELOAD BEHIND)
			if (data.settings.color_mode && data.settings.color_mode !== settings.global.color_mode) {
				const target = data.settings.color_mode;
				delete data.settings.color_mode;
				once("automate_apply_settings", () => {
					this._import_next_step();
				});
				emitter.emit("convert_color_mode", target);
				return;
			}

			// STEP 2: LOAD THE FILE'S SCREEN IF DIFFERENT FROM THE CURRENT ONE
			if (data.screen.slug !== settings.global.current_screen) {
				const slug = data.screen.slug;
				once("automate_apply_settings", () => {
					this._import_next_step();
				});
				emitter.emit("load_screen", { slug: slug, view_init: false });
				return;
			}

			// STEP 3: APPLY VALUES TO THE CURRENT SCREEN
			const settings_list = settings.screen.settings || [];
			for (const entry of data.screen_settings || []) {
				let setting = null;
				if (entry.slug != null) {
					setting = settings_list.find((s) => s.slug === entry.slug) || null;
				}
				if (!setting && entry.index != null && entry.index < settings_list.length) {
					setting = settings_list[entry.index];
				}
				if (setting) {
					setting.value = entry.value;
				}
			}
			this.refresh_screen_setting_bounds();

			const g = settings.global;
			if (data.settings.dot_compensation !== undefined) {
				g.dot_compensation = data.settings.dot_compensation;
			}
			for (const [key, value] of Object.entries(data.settings)) {
				if (key.startsWith("levels_") && key !== "levels_lut") {
					g[key] = value;
				}
			}

			this.update_key++;
			this.$forceUpdate();
			emitter.emit("update_settings", "all");
		},

		convert_image: function(target) {
			(async () => {
			    const { Profile, Transform, eIntent } = jsColorEngine;

			    const initial_color_mode = settings.image.initial_mode;

			    const cmyk = new Profile();
			    await cmyk.loadPromise(asset_url('./profiles/CoatedFOGRA39.icc'));
			    const gray = new Profile();
			    await gray.loadPromise(asset_url('./profiles/Generic_Gray_Profile.icc'));

			    ///////////////////////////////

			    const rgb2cmyk = new Transform({
			        buildLut: true,        // PRE-BAKE THE PIPELINE INTO A 3D LUT
			        dataFormat: 'int8',    // INPUT/OUTPUT AS UINT8CLAMPEDARRAY
			        BPC: true              // BLACK POINT COMPENSATION ON
			    });
			    rgb2cmyk.create('*sRGB', cmyk, eIntent.perceptual);

			    const cmyk2rgb = new Transform({
			        buildLut: true,        // PRE-BAKE THE PIPELINE INTO A 3D LUT
			        dataFormat: 'int8',    // INPUT/OUTPUT AS UINT8CLAMPEDARRAY
			        BPC: true              // BLACK POINT COMPENSATION ON
			    });
			    cmyk2rgb.create(cmyk, '*sRGB', eIntent.perceptual);

			    const gray2cmyk = new Transform({
			        buildLut: true,        // PRE-BAKE THE PIPELINE INTO A 3D LUT
			        dataFormat: 'int8',    // INPUT/OUTPUT AS UINT8CLAMPEDARRAY
			        BPC: true              // BLACK POINT COMPENSATION ON
			    });
			    gray2cmyk.create(gray, cmyk, eIntent.perceptual);

			    const gray2rgb = new Transform({
			        buildLut: true,        // PRE-BAKE THE PIPELINE INTO A 3D LUT
			        dataFormat: 'int8',    // INPUT/OUTPUT AS UINT8CLAMPEDARRAY
			        BPC: true              // BLACK POINT COMPENSATION ON
			    });
			    gray2rgb.create(gray, '*sRGB', eIntent.perceptual);

			    ///////////////////////////////

			    if (initial_color_mode == target ) {
			    	 this.process_image(target, settings.image.compiled_image_data);

			   	} else if (initial_color_mode == "sRGB" && target == "CMYK") {
			   		const output = rgb2cmyk.array(settings.image.compiled_image_data, false, false);
				    const image_array = new Uint8Array(output.buffer, output.byteOffset, output.length);
				    this.process_image(target, image_array);

			   	} else if (initial_color_mode == "Gray" && target == "CMYK") {
			   		const output = gray2cmyk.array(settings.image.compiled_image_data, false, false);
				    const image_array = new Uint8Array(output.buffer, output.byteOffset, output.length);
				    this.process_image(target, image_array);

			   	} else if (initial_color_mode == "CMYK" && target == "sRGB") {
			   		const output = cmyk2rgb.array(settings.image.compiled_image_data, false, false);
				    const image_array = new Uint8Array(output.buffer, output.byteOffset, output.length);
				    this.process_image(target, image_array);

			   	} else if (initial_color_mode == "Gray" && target == "sRGB") {
			   		const output = gray2rgb.array(settings.image.compiled_image_data, false, false);
				    const image_array = new Uint8Array(output.buffer, output.byteOffset, output.length);
				    this.process_image(target, image_array);

			   	} else if (target == "Gray") {
			   		this.process_image(target, settings.image.compiled_image_data);
			   	}

			   	/////////////
			   	// SPECIAL CASE FOR CUSTOM PATTERN SET IN PERMUTATION

			   	if (screen.slug == "permutation") {
			   		this.screen.settings[2].value = 0;
			   		settings.screen.settings[2].value = 0;
			   		this.update_local_settings('screen / pattern_selector / ' +	this.screen_setting.slug);
			   		this.update_key++;
					this.$forceUpdate();
			   	}
			})();
		},

		process_image: function(target, source_byte_array) {

			const imagick = window['magick-wasm'];
			const width = settings.image.source_width;
			const height = settings.image.source_height;

			let target_color_mode = target;
			let initial_color_mode = settings.image.initial_mode;

			imagick.ImageMagick.read(imagick.MagickColors.White, width, height, async image => {

				image.hasAlpha = false;

				if (target_color_mode != initial_color_mode) {
						////////////////////////////////////////////////////
						// CONVERT TO GRAY WITH IMAGICK
					if (target_color_mode == "Gray") {
						image.colorSpace = imagick.ColorSpace[initial_color_mode];
						await image.getPixels(pixels => {
							pixels.setArea(0, 0, width, height, source_byte_array);
						});
						image.colorSpace = imagick.ColorSpace.Gray;
						image.transformColorSpace(imagick.grayProfile, 0);
					} else {
						////////////////////////////////////////////////////
						// USE CONVERTED IMAGE WITH JSCOLORENGINE
						image.colorSpace = imagick.ColorSpace[target_color_mode];
						await image.getPixels(pixels => {
							pixels.setArea(0, 0, width, height, source_byte_array);
						});
					}
				} else {

					// /////////////////////
					// USE SOURCE IMAGE COLOR MODE AND DATA
					image.colorSpace = imagick.ColorSpace[initial_color_mode];
					await image.getPixels(pixels => {
						pixels.setArea(0, 0, width, height, settings.image.compiled_image_data);
					});
				}


				let channels_data = [];
				// GENERATE HD ARRAY FOR PROCESSING
				await image.getPixels(pixels => {
					if (target_color_mode == "Gray") {
						channels_data.push(pixels.toByteArray(0, 0, width, height, 'r'))
					} else if (target_color_mode == "sRGB") {
						channels_data.push(pixels.toByteArray(0, 0, width, height, 'r'));
						channels_data.push(pixels.toByteArray(0, 0, width, height, 'g'));
						channels_data.push(pixels.toByteArray(0, 0, width, height, 'b'));

					} else if (target_color_mode == "CMYK") {
						channels_data.push(pixels.toByteArray(0, 0, width, height, 'c'));
						channels_data.push(pixels.toByteArray(0, 0, width, height, 'm'));
						channels_data.push(pixels.toByteArray(0, 0, width, height, 'y'));
						channels_data.push(pixels.toByteArray(0, 0, width, height, 'k'));
					}
				});
				
				settings.image.image_data = channels_data;
				settings.global.color_mode = target_color_mode;
				reset_visible_channels();
				emitter.emit("clear_engines");
				emitter.emit("load_screen", {"slug":settings.screen.slug, "view_init":false});
				image.dispose();
			});
			

		}

	},
};
</script>

<style scoped>
.tool {
	position: absolute;
	top: var(--menu_bar_height);
	bottom: 0;
	width: 100vw;
	z-index: 2;
}

/*RIGHT SIDEBAR*/
.sidebar_right {
	position: absolute;
	width: var(--sidebar_right_width);
	border-left: var(--gui_border);
	right: 0;
	height: 100%;
	z-index: 2;
	background-color: var(--dark_dark_grey);
	color: var(--light_light_grey);
	padding-top: 0;
	overflow-y: auto;
	overflow-x: hidden !important;
	transition: width var(--sidebar_transition);
	-webkit-box-shadow: 2px 2px 10px 3px black;
	box-shadow: 2px 2px 10px 3px black;
}

.sidebar_right.collapsed {
	width: var(--sidebar_collapsed_width);
	overflow: hidden;
	pointer-events: none;
}

.sidebar_right .sidebar_right_settings {
	width: calc(var(--sidebar_right_width) - 1px);
}

.sidebar_right.collapsed .sidebar_bottom {
	display: none;
}

/*GUI ELEMENTS*/
.field,
.levels {
	background-color: var(--dark_grey);
	border-top: var(--gui_border);
}

.screen_settings,
.histograms,
.color_mode {
	border-top: none;
	background-color: var(--dark_grey);
	border-bottom: 1px solid var(--light_grey);
	width: var(--sidebar_right_width);
}

.color_mode {
	border-top: 1px solid var(--light_grey) !important;
}

.has_channel_group .color_mode {
	border-bottom: none;
}

.settings_title {
	padding: var(--small_padding);
	color:white;
	font-weight:bold;
	padding-top:10px;
	text-align: bottom;
	text-transform: uppercase;
}

.settings_title:not(:first-child) {
    padding-top: 28px;
}

.screen_settings {
	margin-bottom: 150px;
}

.field:hover {
	color: var(--light_green);
}

.field + .field {
	border-top: 1px solid var(--line_grey);
}

/*SIDEBAR BOTTOM*/
.sidebar_bottom {
	background-color: var(--dark_grey);
	position: fixed;
	bottom: 0px;
	width: calc(var(--sidebar_right_width) - 1px);
	border-top: var(--gui_border);
	padding: var(--small_padding);
	z-index: 4;
	font-size: var(--very_small_text_size);
	line-height: var(--very_small_text_lh);
	height: 42px;
}

#save {
	position: absolute;
	bottom: var(--block_padding);
	right: var(--block_padding);
}

.format>label {
	display: inline-block;
	padding: var(--small_padding);
	width: var(--legend_width);
	vertical-align: top;
}

span.multiply {
	margin-left: var(--block_padding);
	margin-right: var(--block_padding);
}


.global_label {
	display: table-cell;
	min-width: var(--legend_width);
	vertical-align: top;
	padding: var(--small_padding);
}

.numbers_blocs {
	display: table-cell;
	width: 100%;
	vertical-align: top;
}

.numbers_bloc {
	position: relative;
	width: inherit;
	padding: var(--small_padding);
	border-bottom: 1px solid var(--line_grey);
	height: var(--gui_base_height);
}

.numbers_bloc:last-child {
	border-bottom: none;
}

.numbers_bloc>label {
	position: absolute;
	left: 0;
	width: 100%;
	cursor: pointer;
}

.numbers_blocs .number {
	right: 0;
}

/*.field.format:hover {
	color:var(--light_light_grey);
}*/

.numbers_bloc:not(:hover) {
	color:var(--light_light_grey);
}




/*////////////////////*/
/*SKELETON MODE*/
/*////////////////////*/

.skeleton {
	background-color: var(--dark_grey) !important;
}

.skeleton * {
	color: transparent !important;
}

.skeleton .button {
	border: 1px solid var(--light_grey);
	background-color: var(--dark_grey) !important;
}

.skeleton .levels > canvas#histogram_display {
	opacity: 0 !important;
}

.skeleton .field,
.skeleton .numbers_bloc+.numbers_bloc,
.skeleton .levels {
	/*background-color: var(--light_grey);*/
	border-top: 1px solid var(--light_grey) !important;
}

.empty_field {
	height: var(--gui_base_height) !important;
}


</style>
