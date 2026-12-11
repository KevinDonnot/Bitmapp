<template>

	<!-- INIT MODAL -->
	<div id="load_panel_background" class="modal_background">

		<div id="load_panel" class="modal shadow">
			<div class="modal_title">{{ translations.NEW_FILE[language] }}</div>

			<!-- SUBTITLE -->
			<div class="modal_content">
				<div class="modal_subtitle">
					<div class="col1">{{ translations.OPEN_FILE[language] }} </div>
					<div class="col2">{{ translations.OR[language] }} </div>
					<div class="col3">{{ translations.CHOOSE_TEST_FILE[language] }} </div>
				</div>


				<!-- BOTTOM PART OF MODAL -->
				<div class="image_choices">


					<!-- DROP ZONE -->
					<label for="file" :class="['image_drop', dragging ? 'dragover' : '']" @drop.prevent="file_input($event)" @dragenter.prevent="dragging = true" @dragover.prevent="dragging = true" @dragleave.prevent="dragging = false">

						<input required ref="file" type="file" id="file" name="file" @change="file_input($event)" multiple>

						<div class="open_infos">
							<div class="open_button light_shadow">{{ translations.OPEN[language] }} </div>
							<div class="open_caption">TIFF, PNG, JPEG, GIF</div>
						</div>
						<div class="open_privacy" v-html="translations.PRIVACY_NOTICE[language]"></div>

					</label>

					<!-- IMAGE PRESETS -->
					<div class="image_presets">
						<img class="image_preset" v-for="(image_preset, index) in image_presets" @click="file_input($event, image_preset[0], image_preset[1])" :key="index" :src="asset_url('./images/presets/'+image_preset[0])" />
					</div>
				</div>



			</div>
		</div>

	</div>

</template>



<script>


export default {
	components: {

	},
	data() {
		return {
			translations: translations,
			language: language,
			global_settings: settings.global,
			image: settings.image,
			format_x: settings.global.format_x,
			format_y: settings.global.format_y,
			all_images: settings.all_images,
			image_presets: [
				["BEGONIA_CMYK_SMALL.jpg", "BEGONIA_CMYK.jpg"],
				["BEGONIA_BLACK_SMALL.jpg", "BEGONIA_BLACK.jpg"],
			],
			accepted_types: ["image/tiff", "image/png", "image/jpeg", "image/gif"],
			dragging: false,
			loaded_images: 0,
			files: []
		}
	},

	mounted: function() {
	},

	methods: {

		file_input: function(event, preset_preview, preset_file) {


			if (event.type == "click") {
				const url_file = new URL("images/presets/" + preset_file, document.baseURI).href;
				const url_preview = new URL("images/presets/" + preset_preview, document.baseURI).href;
				urlToUint8Array(url_file).then((array) => {
					let filename = this.translations.TEST_FILE[this.language];
					this.process_file(array, filename, asset_url(url_preview));
				})
			}

			//console.log("event panel", event);


			////////////////////


			this.files = [];
			// IMAGE DROP
			if (event.type == "change") {
				this.files = event.target.files;
			} else if (event.type == "drop") {
				this.files = event.dataTransfer.files;
			}

			////////////////////////////////
			// CHECK MIME TYPES
			////////////////////////////////
			let mimes = [];
			let accepted_types = Object.values(this.accepted_types);

			let all_accepted = true;
			for (const file of this.files) {
				let mime = file.type;
				let file_accepted = false;
				for (var j = 0; j < accepted_types.length; j++) {
					let accepted_type = accepted_types[j];
					if (mime.indexOf(accepted_type) > -1) {
						file_accepted = true;
						break;
					}
				}
				if (!file_accepted) {
					all_accepted = false;
					break;
				}
			}

			if (!all_accepted) {
				if (this.files.length == 1) {
					alert(this.translations.INCOMPATIBLE_FILE[this.language])
				} else {
					alert(this.translations.INCOMPATIBLE_FILES[this.language])
				}
			}

			////////////////////////////////
			// PUSH ALL IMAGES IN THE GLOBAL VARIABLE AND USE THE FIRST FOR DISPLAY
			////////////////////////////////

			this.loaded_images = 0;

			for (const file of this.files) {
				const reader = new FileReader();
				reader.onload = (read_event) => {
					const array = new Uint8Array(read_event.target.result);
					this.process_file(array, file.name, false);
				};
				reader.readAsArrayBuffer(file);
			}
		},


		//////////////////////////////////////////////////
		//////////////////////////////////////////////////

		process_file: function(byte_array, filename, url_preset) {
			const imagick = window['magick-wasm'];

			settings.image.source_raw_data = byte_array;
			//console.log("raw", byte_array);

			imagick.ImageMagick.read(byte_array, async (image) => {

				let resolution = image.density.x;
				if (image.density.units === imagick.DensityUnit.PixelsPerCentimeter) {
					resolution *= 2.54;
				}
				let color_mode = imagick.ColorSpace[image.colorSpace];
				if (color_mode == undefined) {
					color_mode = Object.keys(imagick.ColorSpace).find((key) => imagick.ColorSpace[key] === image.colorSpace);
				}
				let width = image.width;
				let height = image.height;

				if (resolution == 0 || resolution == 72) {
					resolution = 300;
				}

				console.log(resolution)
				image.hasAlpha = false;


				let channels_data = [];
				// GENERATE HD ARRAY FOR PROCESSING
				await image.getPixels(pixels => {
					if (color_mode == "Gray") {
						channels_data.push(pixels.toByteArray(0, 0, width, height, 'r'))
						settings.image.compiled_image_data = channels_data[0];
					} else if (color_mode == "sRGB") {
						channels_data.push(pixels.toByteArray(0, 0, width, height, 'r'));
						channels_data.push(pixels.toByteArray(0, 0, width, height, 'g'));
						channels_data.push(pixels.toByteArray(0, 0, width, height, 'b'));
						settings.image.compiled_image_data = pixels.toByteArray(0, 0, width, height, 'rgb');

					} else if (color_mode == "CMYK") {
						channels_data.push(pixels.toByteArray(0, 0, width, height, 'c'));
						channels_data.push(pixels.toByteArray(0, 0, width, height, 'm'));
						channels_data.push(pixels.toByteArray(0, 0, width, height, 'y'));
						channels_data.push(pixels.toByteArray(0, 0, width, height, 'k'));
						settings.image.compiled_image_data = pixels.toByteArray(0, 0, width, height, 'cmyk');
					}
				});

				settings.image.image_data = channels_data;


				//////////////////////////////////////////////////////
				let histogram_source_blob;
				
				if (url_preset != false) {
					// USE SMALL PRESET IMAGE IF A PRESET IS SELECTED
					histogram_source_blob = url_preset;
				} else {
					// OTHERWISE GENERATE SMALL PREVIEW IN RGB FOR UPLOADED IMAGES ONLY
					image.resize(0, 100);
					if (color_mode == "CMYK") {
						image.colorSpace = imagick.ColorSpace.sRGB;
					}
					await image.write(imagick.MagickFormat.Png, data => {
						const blob = new Blob([data], { type: 'image/png' });
						histogram_source_blob = URL.createObjectURL(blob);
					});
				}

				// OUTPUT EVERYTHING
				this.add_image(width, height, filename, resolution, color_mode, channels_data, histogram_source_blob)
				image.dispose();
			});

		},



		///////////////////////////////////////////////////
		// ADD IMAGE TO GLOBAL VARIABLES WHEN LOADED
		add_image: function(width, height, filename, resolution, color_mode, channels_data, histogram_source_blob) {

			settings.image.filename = filename;
			settings.image.image_data = channels_data;
			settings.image.source_width = width;
			settings.image.source_height = height;
			settings.image.resolution = resolution;
			settings.image.ratio = width / height;
			settings.image.initial_mode = color_mode;
			if (settings.image.histogram_source_blob != undefined && settings.image.histogram_source_blob.startsWith("blob:")) {
				URL.revokeObjectURL(settings.image.histogram_source_blob);
			}
			settings.image.histogram_source_blob = histogram_source_blob;
			settings.global.format_x = (width / resolution * inch_to_mm).toFixed(2);
			settings.global.format_y = (height / resolution * inch_to_mm).toFixed(2);
			settings.global.definition_x = width;
			settings.global.definition_y = height;
			settings.global.color_mode = color_mode;
			reset_visible_channels();


			this.all_images.push(this.image);
			this.loaded_images++;

			// EXIT MODAL IF ALL IMAGES ARE LOADED
			if (this.loaded_images >= this.files.length) {
				emitter.emit("prepare_histogram");
				emitter.emit("load_screen", {"slug":settings.global.current_screen, "view_init":true});
				this.$emit('hide_modal');

			}
		}
	}
}
</script>


<style scoped>

.modal {
	height:auto;
	width: 1000px;
	margin-left:-500px;
}

.modal_subtitle {
	position: relative;
	background-color: var(--light_light_grey);
	padding: var(--menubar_padding);
	width: 100%;
	display: table;
}

.modal_subtitle>div {
	display: table-cell;
	text-align: center;
}

.modal_subtitle>.col1,
.modal_subtitle>.col3 {
	width: 48%;
}

.image_choices {
	display: table;
	padding-bottom: 8px;
	padding-top: 5px;
	width: 100%;
	border-spacing: 8px 0;
}

.image_drop,
.image_presets {
	position: relative;
	display: table-cell;
	width: 50%;
}

.image_drop {
	border-radius: 8px;
	border: 1.5px dashed black;
	cursor: pointer;
	transition: var(--gui_transition);
}

.image_drop:hover {
	background-color: white;

}

.image_presets {
	display: grid;
	grid-template-columns: 1fr 1fr;
	grid-gap: 8px;
	width: 100%;
}

.image_preset {
	width: 100%;
	object-fit: cover;
	cursor: pointer;
	opacity: 0.7;
	border: 1px solid var(--dark_grey);
	transition: opacity 0.2s;
}

.image_preset:hover {
	opacity: 1;
	/*border: 1px solid var(--dark_grey);*/
}

/*.image_preset */

/*/////////////////*/

.open_infos {
	position: absolute;
	text-align: center;
	top: 50%;
	left: 50%;
	transform: translate(-50%, -50%);
}

.open_button {
	font-size: 42px;
	height: 2.3em;
	padding: 1em 1em 1em 1em;
	color: var(--light_light_grey);
	background-color: var(--dark_grey);
	text-transform: uppercase;
	border-radius: 2.3em;
	margin-bottom: 10px;

}

.open_privacy {
	position: absolute;
	left: 0;
	right: 0;
	bottom: 0;
	padding: var(--block_padding);
	text-align: center;
	font-size: var(--very_small_text_size);
	line-height: var(--very_small_text_lh);
	color: var(--dark_grey);
}

.image_drop input[type=file] {
	position: absolute;
	top: 0;
	right: 0;
	bottom: 0;
	left: 0;
	padding: 0;
	opacity: 0;
	cursor: pointer;
	box-sizing: border-box;
}

.image_drop.dragover {
	background-color: white;
}


/*///////////////*/
</style>