<template>
	<!-- RIGHT SIDEBAR -->
	<div id="toolbar" :class="['sidebar_right', skeleton ? 'skeleton' : '']">
		<div class="sidebar_right_settings">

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
							:max_value="screen_setting.max"
							:step="screen_setting.step"
							:unit="screen_setting.unit"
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
							@change_value="
								{
									screen_setting.value = $event;
									update_local_settings(
										'screen / pattern_selector / ' +
											screen_setting.slug,
									);
									//console.log($event);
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
			update_key:0

		};
	},

	
	computed: {

    },
	mounted: function () {
		emitter.on("load_screen", (data) => {

			let screen_slug = data.slug;
			let view_init = data.view_init;

			let screen_url = "./trames/" + screen_slug + "/";
			settings.global.current_screen = screen_slug;
			
			
			$.getMultiScripts([screen_slug + ".js"], screen_url).done(
				(...results) => {
					let parametres_trame = eval(results[0][0])();
					let settings_new = parametres_trame.settings;
					let settings_old = this.screen.settings;

					let parametres_trame_merged = this.merge_settings(parametres_trame,	settings_old);
					this.screen = parametres_trame_merged;
					settings.screen = parametres_trame_merged;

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
	},

	methods: {
		update_local_settings: function (trigger) {
			// UPDATE GLOBAL VARIABLES FOR SCREEN AND LEVELS
			settings.screen = this.screen;
			if (trigger.slice(0,6) == "levels") {
				settings.global[trigger] = this.global_settings[trigger];
			}

			if (trigger == "color_mode") {
				this.color_mode = settings.global.color_mode;
			}
			this._.parent.refs.views.update_panzoom();
			//update_panzoom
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

		merge_settings: function (parametres_trame, settings_old) {
			let settings_new = parametres_trame.settings;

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
								if (parametres_trame.slug == "permutation" && settings_new[i].slug == "custom_patterns") {
									settings_new[i].value = 0;
								}

							} else {
								// WARNING TODO
							}
						}
					}
				}

				
			}

			parametres_trame.settings = settings_new;
			return parametres_trame;
		},

		convert_image: function(target) {
			(async () => {
			    const { Profile, Transform, eIntent } = jsColorEngine;

			    const initial_color_mode = settings.image.initial_mode;

			    const cmyk = new Profile();
			    await cmyk.loadPromise('./profiles/CoatedFOGRA39.icc');
			    const gray = new Profile();
			    await gray.loadPromise('./profiles/Generic_Gray_Profile.icc');

			    ///////////////////////////////

			    const rgb2cmyk = new Transform({
			        buildLut: true,        // pre-bake the pipeline into a 3D LUT
			        dataFormat: 'int8',    // input/output as Uint8ClampedArray
			        BPC: true              // black point compensation on
			    });
			    rgb2cmyk.create('*sRGB', cmyk, eIntent.perceptual);

			    const cmyk2rgb = new Transform({
			        buildLut: true,        // pre-bake the pipeline into a 3D LUT
			        dataFormat: 'int8',    // input/output as Uint8ClampedArray
			        BPC: true              // black point compensation on
			    });
			    cmyk2rgb.create(cmyk, '*sRGB', eIntent.perceptual);

			    const gray2cmyk = new Transform({
			        buildLut: true,        // pre-bake the pipeline into a 3D LUT
			        dataFormat: 'int8',    // input/output as Uint8ClampedArray
			        BPC: true              // black point compensation on
			    });
			    gray2cmyk.create(gray, cmyk, eIntent.perceptual);

			    const gray2rgb = new Transform({
			        buildLut: true,        // pre-bake the pipeline into a 3D LUT
			        dataFormat: 'int8',    // input/output as Uint8ClampedArray
			        BPC: true              // black point compensation on
			    });
			    gray2rgb.create(gray, '*sRGB', eIntent.perceptual);

			    ///////////////////////////////

			    if (initial_color_mode == target ) {
			    	 this.process_image(target, settings.image.compiled_image_data);

			   	} else if (initial_color_mode == "sRGB" && target == "CMYK") {
			   		const sortie = rgb2cmyk.array(settings.image.compiled_image_data, false, false);
				    const image_array = new Uint8Array(sortie.buffer, sortie.byteOffset, sortie.length);
				    this.process_image(target, image_array);

			   	} else if (initial_color_mode == "Gray" && target == "CMYK") {
			   		const sortie = gray2cmyk.array(settings.image.compiled_image_data, false, false);
				    const image_array = new Uint8Array(sortie.buffer, sortie.byteOffset, sortie.length);
				    this.process_image(target, image_array);

			   	} else if (initial_color_mode == "CMYK" && target == "sRGB") {
			   		const sortie = cmyk2rgb.array(settings.image.compiled_image_data, false, false);
				    const image_array = new Uint8Array(sortie.buffer, sortie.byteOffset, sortie.length);
				    this.process_image(target, image_array);

			   	} else if (initial_color_mode == "Gray" && target == "sRGB") {
			   		const sortie = gray2rgb.array(settings.image.compiled_image_data, false, false);
				    const image_array = new Uint8Array(sortie.buffer, sortie.byteOffset, sortie.length);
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
				emitter.emit("clear_engines");
				emitter.emit("load_screen", {"slug":settings.screen.slug, "view_init":false});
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
	-webkit-box-shadow: 2px 2px 10px 3px black;
	box-shadow: 2px 2px 10px 3px black;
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
	height: 50px;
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
