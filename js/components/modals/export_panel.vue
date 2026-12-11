<template>
	<!-- INIT MODAL -->
	<div class="modal_background" @click.self="$emit('hide_modal')">
		<div id="export_panel" :class="['modal', 'shadow', wait_cursor ? 'processing' : '']" >
			 <!-- this.$els.myBtn -->
			<div class="modal_title">{{ translations.EXPORT[language] }}</div>
			<img class="modal_close" :src="asset_url('images/cross_30_light_grey.png')" @click.self="$emit('hide_modal')" />

			<div class="modal_content">
				
				<!-- /////////////////////////////////// -->
				<!-- FILE -->
				<div class="file">
					<div>
						<!-- INPUT TEXT FOR FILENAME -->
						<input type="text" id="filename" name="filename" v-model="filename" placeholder="Nom de fichier"/>
					</div>
				</div>





				<!-- /////////////////////////////////// -->
				<div class="export_settings">
					<!-- FILE FORMAT  -->
					<div class="format" @blur="open = false">
						<radio
							id="format"
							:label="translations.FILE_FORMAT[language]"
							:all_values="export_values_from_color_mode()"
							:current_value="file_format"
							:black="false"
							:description="translations.FILE_FORMAT_DESCRIPTION[language]"
							@change_value="file_format = $event; check_allowed_resolution(); generate_filename(image.filename); check_custom_resolution();"
						>
						</radio>
						
					</div>

					<!-- RESOLUTION -->
					<div class="resolution">
						<radio
							id="resolution"
							ref="resolution"
							:key="resolution_update"
							:label="translations.RESOLUTION[language]"
							:all_values="[
								{
									mode: 75,
									label: {
										'EN': '75 dpi',
										'FR': '75 dpi',
									}
								},
								{
									mode: 150,
									label: {
										'EN': '150 dpi',
										'FR': '150 dpi',
									}
								},
								{
									mode: 300,
									label: {
										'EN': '300 dpi',
										'FR': '300 dpi',
									}
								},
								{
									mode: 450,
									label: {
										'EN': '450 dpi',
										'FR': '450 dpi',
									}
								},
								{
									mode: 600,
									label: {
										'EN': '600 dpi',
										'FR': '600 dpi',
									}
								},
								{
									mode: 800,
									label: {
										'EN': '800 dpi',
										'FR': '800 dpi',
									}
								}
								,
								{
									mode: 812,
									label: {
										'EN': '812 dpi',
										'FR': '812 dpi',
									}
								},
								{
									mode: 1200,
									label: {
										'EN': '1200 dpi',
										'FR': '1200 dpi',
									}
								},
								{
									mode: 'custom',
									label: {
										'EN': 'Custom',
										'FR': 'Personnalisée',
									}
								},
							]"
							:current_value="global_settings.resolution"

							:max_value="export_max_resolution"
							:black="false"
							:description="translations.RESOLUTION_DESCRIPTION[language]"						
							@change_value="calculate_export_definition($event, 'radio');"
						>
						</radio>

						<div id="custom_resolution" :class="[global_settings.resolution == 'custom' ? '' : 'hide']">
							<input type="number" min="1" step="1" max="2560"
								inputmode="numeric" pattern="\d*"
								ref="custom_resolution"
								id="custom_resolution"
								name="custom_resolution"
								v-model.number="custom_resolution"
								@input="check_custom_resolution();"/>
							<span>dpi</span>
						</div>

					</div>

					<!-- DOT GAIN COMPENSATION -->
					<div class="gain_compensation">
						<radio
							id="dot_compensation"
							:label="translations.GAIN_COMPENSATION[language]"
							:all_values="[
								{
									mode: 'none',
									label: translations.NONE
								},
								{
									mode: 'offset_coated',
									label: translations.OFFSET_COATED
								},
								{
									mode: 'offset_uncoated',
									label: translations.OFFSET_UNCOATED
								},
								{
									mode: 'silkscreen_corse',
									label: translations.SILKSCREEN_CORSE
								},
								{
									mode: 'silkscreen_fine',
									label: translations.SILKSCREEN_FINE
								},
								{
									mode: 'risography',
									label: translations.RISOGRAPH
								},
								{
									mode: 'indigo',
									label: translations.INDIGO
								},
							]"
							:current_value="global_settings.dot_compensation"
							:black="false"
							:description="translations.GAIN_COMPENSATION_DESCRIPTION[language]"
							@change_value=" { global_settings.dot_compensation = $event;}">
						</radio>
					</div>
				</div>


				<!-- /////////////////////////////////// -->
				<!-- ADJUST ANGLE -->
				<template v-if="screen.possible_moire == true">
					<div class="warning_moire">
						<div v-html="translations.WARNING_MOIRE[language]"></div>
						<div>	
							<input class="checkbox" type="checkbox" id="adjust_angle" name="adjust_angle" v-model="adjust_angle">
							<label for="adjust_angle">
								{{ translations.ADJUST_ANGLE[language] }}
							</label>
						</div>
						
					</div>
					
				</template>


				<!-- BOTTOM BUTTONS -->
				<div class="bottom_buttons">
					<div>
						<click_button
							id="cancel"
							:text="translations.CANCEL[language]"
							black="false"
							@click.self="$emit('hide_modal')"
						></click_button>
						<click_button id="save" ref="save" :text="translations.SAVE_IMAGE[language]" black="true" action="save_image"></click_button>
					</div>
				</div>

				<div class="info_feeback">
					{{ format_number(format_x) }} &times; {{ format_number(format_y) }}&nbsp;mm<br />
					{{ export_definition_x }} &times; {{ export_definition_y }}&nbsp;px
				</div>
			</div>
		</div>
	</div>
</template>

<script>
import radio from "../ui_elements/radio.vue";
import click_button from "../ui_elements/click_button.vue";
import number from "../ui_elements/number.vue";
import checkbox from "../ui_elements/checkbox.vue";

export default {
	// IMAGE SETTING : ADD IMAGE SIDEBAR FOR SETTING FORMAT AND COLOR MODE
	components: {
		radio,
		click_button,
		number,
		checkbox,
	},
	data() {
		return {
			translations: translations,
			language: language,
			global_settings: settings.global,
			engines: settings.global.engines,
			open: false,
			image: settings.image,
			filename: "",
			screen:settings.screen,
			format_x: settings.global.format_x,
			format_y: settings.global.format_y,
			export_definition_x: 0,
			export_definition_y: 0,
			wait_cursor: false,
			extensions: {
				tiff_1bit: "tiff",
				pdf_1bit: "pdf",
				merged_preview_tiff: "tiff",
				merged_preview_jpeg: "jpeg",
				merged_preview_png: "png"
			},
			default_format: {
				'Gray': "tiff_1bit",
				'sRGB': "tiff_1bit",
				'CMYK': "pdf_1bit",
			},
			file_format: "",
			custom_resolution: 200,
			workers: [],
			gpu_max_size: 0,
			export_max_resolution: 2560,
			resolution_update: 0,
			adjust_angle:false
		};
	},

	created: function() {
		// GET MAX GPU SIZE
		this.gpu_max_size = this.engines[0].limit.texture_size;
		this.file_format = this.default_format[this.global_settings.color_mode];
	},

	mounted: function () {

		

		// INIT VALIDATION EVENT WITH ENTER KEY
		document.addEventListener("keyup", this.enter_key_save);
		document.addEventListener("keydown", this.escape_key_close);

		///////////////////////
		emitter.emit("stop_loop");
		this.generate_filename(settings.image.filename);
		this.calculate_export_definition(this.global_settings.resolution);

		///////////////////////
		emitter.on("save_image", () => {
			this.wait_cursor = true;
			const color_mode = this.global_settings.color_mode;
			const width = this.export_definition_x;
			const height = this.export_definition_y;
			const format_x = this.global_settings.format_x;
			const format_y = this.global_settings.format_y;
			const resolution = this.global_settings.resolution;

			// APPLY DOT GAIN COMPENSATION FOR EXPORT ONLY
			this.apply_dot_compensation();

			if (this.file_format == "tiff_1bit") {

				this.get_ccitt(color_mode, width, height, (ccitt_data) => {
					this.create_1bit_tiffs(width, height, resolution, ccitt_data);
				});

			} else if (this.file_format == "pdf_1bit") {

				this.get_ccitt(color_mode, width, height, (ccitt_data) => {
					this.create_1bit_pdf(format_x, format_y, width, height, ccitt_data);
				});

			} else if (this.file_format == "merged_preview_tiff" || this.file_format == "merged_preview_jpeg" || this.file_format == "merged_preview_png") {
				this.generate_merged_preview(color_mode, width, height, resolution, this.extensions[this.file_format]);
			}

			// ALL PIXELS HAVE BEEN READ SYNCHRONOUSLY : BACK TO NO COMPENSATION FOR PREVIEW
			this.reset_dot_compensation();

		});

		///////////////////////
		emitter.on("downloaded", () => {
			this.wait_cursor = false;
			this.$emit("hide_modal");
		});

		///////////////////////
		emitter.emit("automate_save_image");

	},

	unmounted: function () {
		emitter.emit("restart_loop");
		emitter.all.delete("save_image")
		document.removeEventListener("keyup", this.enter_key_save);
		document.removeEventListener("keydown", this.escape_key_close);
	},

	methods: {
		apply_dot_compensation: function() {
			let profile = this.global_settings.dot_compensation || "none";
			for (let engine of this.engines) {
				// SKIP FRAMEBUFFER SCREENS : THEY SAMPLE view_frames.lut AND WOULD NEED A FULL RE-RENDER
				if (engine.screen.has_framebuffer) continue;
				engine.set_dot_compensation_curve(profile);
			}
		},

		reset_dot_compensation: function() {
			for (let engine of this.engines) {
				if (engine.screen.has_framebuffer) continue;
				engine.set_dot_compensation_curve("none");
			}
		},

		generate_filename: function (source) {

			let filename = source.split(".");
			if (filename.length > 1) {
				filename.pop();
			}

			let extension = this.extensions[this.file_format];
	
			let screen_name = settings.screen.name[this.language].toUpperCase();
			screen_name = screen_name.replace("(", "");
			screen_name = screen_name.replace(")", "");
			screen_name = screen_name.replace("’", "");
			screen_name = screen_name.replace(" ", "_");
			screen_name = screen_name.replace("Ï", "I");
			screen_name = screen_name.replace("É", "E");

			let screen_size = settings.screen.settings[0].value;
			this.filename = filename+"_"+screen_name+"_"+screen_size+"."+ extension;
		},

		format_number: function (value) {
			const text = String(value ?? "");
			const match = text.match(/^([^.,]*)([.,])?(.*)$/);
			if (!match[2]) return text;
			const separator = this.language == "FR" ? "," : ".";
			return match[1] + separator + match[3].replace(/[.,]/g, "");
		},

		calculate_export_definition: function (input, source) {

			

			let resolution = input;
			if (source == 'custom' ||  input == 'custom') {
				this.global_settings.resolution = 'custom';
				resolution = this.custom_resolution;
			} else {
				this.global_settings.resolution = resolution;
			}


			let def_x = Math.floor((resolution * this.format_x) / inch_to_mm);
			let def_y = Math.floor((resolution * this.format_y) / inch_to_mm);
			def_x -= def_x % 8;
			def_y -= def_y % 8;
			
			this.export_definition_x = def_x;
			this.export_definition_y = def_y;
		},

		generate_merged_preview: function (color_mode, width, height, resolution, extension) {
			// GET ENGINE DATA
			let colors_arrays = new Array();
			for (let engine of this.engines) {
				engine.get_result_as_array(width, width, height, 0, 0, this.adjust_angle ? 1 : 0, function (data, color_id) {
					colors_arrays.push(data);
				});
			}

			let output_resolution = resolution;
			if (resolution == 'custom') {
				output_resolution = this.custom_resolution;
			}

			console.log(output_resolution);

			// COMPOSE MIXED ARRAY BY ASSIGNING VALUES FROM DIFFERENT ENGINES DATA
			let mixed_array;
			if (color_mode == "Gray") {
				mixed_array = colors_arrays[0];
			} else if (color_mode == "sRGB") {
				mixed_array = new Array(colors_arrays[0].length * 3);
				for (let i = 0; i < mixed_array.length; i += 3) {
					mixed_array[i] = colors_arrays[0][i / 3];
					mixed_array[i + 1] = colors_arrays[1][i / 3];
					mixed_array[i + 2] = colors_arrays[2][i / 3];
				}
			} else if (color_mode == "CMYK") {
				mixed_array = new Array(colors_arrays[0].length * 4);
				for (let i = 0; i < mixed_array.length; i += 4) {
					mixed_array[i] = 255-colors_arrays[0][i / 4];
					mixed_array[i + 1] = 255-colors_arrays[1][i / 4];
					mixed_array[i + 2] = 255-colors_arrays[2][i / 4];
					mixed_array[i + 3] = 255-colors_arrays[3][i / 4];
				}
			}

			// COMPOSE IMAGE WITH IMAGICK
			const imagick = window["magick-wasm"];
			imagick.ImageMagick.read(imagick.MagickColors.White, width, height, async (image) => {
				image.hasAlpha = false;
				image.density = new imagick.Density(output_resolution, output_resolution, imagick.DensityUnit.PixelsPerInch);

				if (color_mode == "Gray") {
					image.colorSpace = imagick.ColorSpace.Gray;
				} else if (color_mode == "sRGB") {
					image.colorSpace = imagick.ColorSpace.sRGB;
				} else if (color_mode == "CMYK") {
					image.colorSpace = imagick.ColorSpace.CMYK;
				}

				await image.getPixels((pixels) => {
					pixels.setArea(0, 0, width, height, mixed_array);
				});

				image.flip();

				if (extension == "tiff") {
					await image.write(imagick.MagickFormat.Tiff, (data) => {
						const blob = new Blob([data], { type: "image/tiff" });
						this.download_all([blob]);
					});
				} else if (extension == "jpeg") {
					await image.write(imagick.MagickFormat.Jpeg, (data) => {
						const blob = new Blob([data], { type: "image/jpeg" });
						this.download_all([blob]);
					});
				}  else if (extension == "png") {
					await image.write(imagick.MagickFormat.Png, (data) => {
						const blob = new Blob([data], { type: "image/png" });
						this.download_all([blob]);
					});
				}

				image.dispose();
			});
		},

		clear_workers: function() {
			for (let i = 0; i < this.workers.length; i++) {
				if (this.workers[i] != undefined) {
					this.workers[i].terminate();
				}
			}
			this.workers = [];
			this.workers.length = 0;
		},
	
		get_ccitt: function (color_mode, width, height, callback) {
			// PREPARE IMAGE DATA FOR EXPORT
			// CONCAT DATA AS ARRAYS OF LINES OF 0 AND 1 AS CHARACTER

			////////////////////////// EXPORT FUNCTION
			this.clear_workers();


			// GLOBAL PARAMETERS
			let fullimage_width = width;
			let fullimage_height = height;
			let max_tex_size = this.engines[0].gl.getParameter(this.engines[0].gl.MAX_TEXTURE_SIZE)-1;
			max_tex_size = 2048;

			let color_count = 1;
			if (color_mode == "sRGB") {
				color_count = 3;
			} else if (color_mode == "CMYK") {
				color_count = 4;
			}

			///////////////////////////////////
			// SEND WORK TO WORKERS
			let channel_CCITT_blobs = new Array(color_count);
			let channel_finished = 0;

			// CHECK FINISHED MERGED ENGINES
			const check_finished_engines = () => {
				if (channel_finished == this.engines.length) {
					callback(channel_CCITT_blobs);
				}
			}

			// LOOP OVER ALL COLOR ENGINES
			for (let i=0; i < this.engines.length; i++) {

				// TILE RENDERER TO WORK AROUND THE WEBGL MAX TEXTURE SIZE
				let n_tile_x = Math.ceil(fullimage_width / max_tex_size);
				let n_tile_y = Math.ceil(fullimage_height / max_tex_size);

				let tiles = Array.from(Array(n_tile_y), () => new Array(n_tile_x));
				let tiles_finished = 0;

				for (let y=0; y<n_tile_y; y++) {
					for (let x=0; x<n_tile_x; x++) {
						let tile_coord = [x, y];
						let tile_width = max_tex_size;
						let tile_height = max_tex_size;
						let offset_x = x * max_tex_size;
						let offset_y = y * max_tex_size;

						if (offset_x + tile_width > fullimage_width) {
							tile_width = fullimage_width - offset_x;
						}
						if (offset_y + tile_height > fullimage_height) {
							tile_height = fullimage_height - offset_y;
						}

						///////////////////
						// GET ENGINE IMAGE DATA
						this.engines[i].get_result_as_array(fullimage_width, tile_width, tile_height, offset_x, offset_y, this.adjust_angle ? 1 : 0, (pixels, color_id) => {

							let x = tile_coord[0];
							let y = tile_coord[1];

							tiles[y][x] = [pixels, tile_width, tile_height];
							tiles_finished++;

							if (tiles_finished == n_tile_x*n_tile_y) {
								this.merge_tiles(fullimage_width, fullimage_height, tiles, max_tex_size, (merged_ccitt) => {
									// ENGINE FINISHED
									channel_finished++;
									channel_CCITT_blobs[color_id] = merged_ccitt;
									check_finished_engines();
								});
							}
						});
					}
				}				
			}


		},


		merge_tiles: function (width, height, tiles, max_tex_size, callback) {

			// TRIGGER MERGER + CCITT WORKER
			let merger_worker = new Worker(asset_url("js/libraries/tiles_merger_encoder.js"));
			merger_worker.postMessage({ width, height, tiles, max_tex_size });
			merger_worker.onmessage = (event) => {
				merger_worker.terminate();
				callback(event.data.merged_image);
			}

		},

		create_1bit_tiffs: function (width, height, resolution, ccitt_channels) {

			let channel_finished = 0;
			let tiffs = new Array(ccitt_channels.length);

			const check_finished_channels = () => {
				if (channel_finished == ccitt_channels.length) {
					this.download_all(tiffs);
				}
			}

			let output_resolution = resolution;
			if (resolution == 'custom') {
				output_resolution = this.custom_resolution;
			}

			for (let i=0; i < ccitt_channels.length; i++) {
				let ccitt_data = ccitt_channels[i];
				let tiff_worker = new Worker(asset_url("js/libraries/tiff_ccitt_worker.js"));
				tiff_worker.postMessage({ width, height, ccitt_data, options: {xResolution: output_resolution, yResolution: output_resolution} });
				tiff_worker.onmessage = (event) => {
					tiff_worker.terminate();
					channel_finished++;
					tiffs[i] = event.data.blob;
					check_finished_channels();
				}
			}			
		},

		create_1bit_pdf (format_x, format_y, width, height, ccitt_channels) {

			let pdf_worker = new Worker(asset_url("js/libraries/pdfx4-devicen-ccitt_worker.js"));

			(async() => {
				const response = await fetch(asset_url("profiles/PSOcoated_v3.icc"))
				const icc_blob = await response.blob()

				let pdf_data =  {
					type:"generate",
					widthMm: parseFloat(format_x),
					heightMm: parseFloat(format_y),
					widthPx: width,
					heightPx: height,
					iccBlob: icc_blob,
					images: new Array(ccitt_channels.length)
				}

				for (let i=0; i<ccitt_channels.length; i++) {
					let channel_name = "Black";

					if (ccitt_channels.length == 4) {
						switch (i) {
							case 0:
								channel_name = "Cyan"; break;
							case 1:
								channel_name = "Magenta"; break;
							case 2:
								channel_name = "Yellow"; break;
							case 3:
								channel_name = "Black"; break;
						}
					}
					let channel = {
						blob: ccitt_channels[i],
						plate: {
						  type: "CMYK", 			// "CMYK"|"SPOT"
						  name: channel_name 	//name: "Cyan"|"Magenta"|"Yellow"|"Black"|spotName
						  //cmyk?: [C,M,Y,K] 	// SPOT SIMULATION COLOR - ONLY REQUIRED/RELEVANT FOR SPOT ALTERNATE
						}
					}

					pdf_data.images[i] = channel;
				}

				pdf_worker.postMessage(pdf_data);
				pdf_worker.onmessage = event => {

				    const message = event.data;

				    if (message.type === "progress") {
				        //log.textContent = message.progress + "% — " + message.stage;
				        return;
				    }
				
				    if (message.type === "error") {
					    console.error(message.message);
				        return;
				    }
				
				    if (message.type === "done") {
				    	this.save_file(message.blob, this.filename).then((ok) => {
				    		if (ok !== false) {
				    			emitter.emit("downloaded");
				    			emitter.emit("automate_final_callback");
				    		} else {
				    			this.wait_cursor = false;
				    		}
				    	});
				    }
			
				};
			})();			
		},

		// IN TAURI: NATIVE SAVE DIALOG + WRITE VIA RUST COMMAND.
		// ELSEWHERE: FILESAVER (BROWSER DOWNLOAD), UNCHANGED.
		save_file: async function (blob, filename) {
			if (!is_tauri) {
				saveAs(blob, filename);
				return true;
			}
			const path = await window.__TAURI__.dialog.save({ defaultPath: filename });
			if (!path) return false;
			const bytes = new Uint8Array(await blob.arrayBuffer());
			let binary = "";
			for (let i = 0; i < bytes.length; i += 0x8000) {
				binary += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
			}
			await window.__TAURI__.core.invoke("write_file", { path: path, data: btoa(binary) });
			return true;
		},
		download_all: function (blobs) {
			// GRAY SCALE IMAGE : SAVE ONE FILE
			if (blobs.length == 1) {
				this.save_file(blobs[0], this.filename).then((ok) => {
					if (ok !== false) {
						emitter.emit("downloaded");
						emitter.emit("automate_final_callback");
					} else {
						this.wait_cursor = false;
					}
				});
			} else {
				// FOR RGB AND CYMK : SAVE ALL LAYERS IN A ZIP ARCHIVE WITH EXPLICIT NAMES
				var zip_archive = new JSZip();

				for (var i = 0; i < blobs.length; i++) {
					let filename = this.filename;

					if (this.global_settings.color_mode == "sRGB") {
						if (i == 0) {
							filename = filename.slice(0, filename.length - 5) + "_R" + filename.slice(-5);
						} else if (i == 1) {
							filename = filename.slice(0, filename.length - 5) + "_G" + filename.slice(-5);
						} else if (i == 2) {
							filename = filename.slice(0, filename.length - 5) + "_B" + filename.slice(-5);
						}
					} else if (this.global_settings.color_mode == "CMYK") {
						if (i == 0) {
							filename = filename.slice(0, filename.length - 5) + "_C" + filename.slice(-5);
						} else if (i == 1) {
							filename = filename.slice(0, filename.length - 5) + "_M" + filename.slice(-5);
						} else if (i == 2) {
							filename = filename.slice(0, filename.length - 5) + "_Y" + filename.slice(-5);
						} else if (i == 3) {
							filename = filename.slice(0, filename.length - 5) + "_K" + filename.slice(-5);
						}
					}
					zip_archive.file(filename, blobs[i]);
				}

				zip_archive.generateAsync({ type: "blob" }).then((content) => {
					let archive_name = this.image.filename.split(".");
					if (archive_name.length > 1) {
						archive_name.pop();
					}
					archive_name += "_BTMP";
					this.save_file(content, archive_name + ".zip").then((ok) => {
						if (ok !== false) {
							emitter.emit("downloaded");
							emitter.emit("automate_final_callback");
						} else {
							this.wait_cursor = false;
						}
					});
				});
			}
		},
		escape_key_close: function(event) {
			if (event.key === "Escape") {
				event.preventDefault();
				this.$emit("hide_modal");
			}
		},
		enter_key_save: function(event) {
			event.preventDefault();
		    if (event.keyCode === 13) {
		    	emitter.emit("save_image");
		    }
		},

		export_values_from_color_mode: function() {
			if (this.global_settings.color_mode == "Gray") {
				return [
					{
						mode: 'tiff_1bit',
						label: translations.TIFF,
						label_sup: () => { return "("+this.translations.BITMAP[this.language]+")" }
					},
					{
						mode: 'pdf_1bit',
						label: translations.PDF,
						label_sup: () => { return "("+this.translations.BITMAP[this.language]+")" }
					},
					{
						mode: 'merged_preview_png',
					 	label: translations.PNG,
					 	label_sup: () => { return "("+this.translations.PREVIEW[this.language]+")" }
					 },
					{
						mode: 'merged_preview_jpeg',
						label: translations.JPEG,
						label_sup: () => { return "("+this.translations.PREVIEW[this.language]+")" }
					},
				]
			} else if (this.global_settings.color_mode == "sRGB") {
				return [
					{
						mode: 'tiff_1bit',
						label: translations.TIFF,
						label_sup: () => { return "("+this.translations.SEPARATED_CHANNELS[this.language]+")" }
					},
					{
						mode: 'merged_preview_tiff',
						label: translations.TIFF,
						label_sup: () => { return "("+this.translations.MERGED_CHANNELS[this.language]+")" }
					},
					{
						mode: 'merged_preview_png',
					 	label: translations.PNG,
					 	label_sup: () => { return "("+this.translations.PREVIEW[this.language]+")" }
					 },
					{
						mode: 'merged_preview_jpeg',
						label: translations.JPEG,
						label_sup: () => { return "("+this.translations.PREVIEW[this.language]+")" }
					}
				]
			} else if (this.global_settings.color_mode == "CMYK") {
				return [
					{
						mode: 'pdf_1bit',
						label: translations.PDF,
						label_sup: () => { return "("+this.translations.OVERPRINTED_BITMAPS[this.language]+")" }
					},
					{
						mode: 'tiff_1bit',
						label: translations.TIFF,
						label_sup: () => { return "("+this.translations.SEPARATED_BITMAPS[this.language]+")" }
					},
					// {
					// 	mode: 'merged_preview_tiff',
					// 	label: translations.TIFF,
					// 	label_sup: () => { return "("+this.translations.PREVIEW[this.language]+")" }
					// },
					{
						mode: 'merged_preview_jpeg',
						label: translations.JPEG,
						label_sup: () => { return "("+this.translations.PREVIEW[this.language]+")" }
					},
				]
			}
		},

		check_allowed_resolution: function() {
			if (this.file_format.indexOf("merge") != -1) {
				this.export_max_resolution = this.get_gpu_max_resolution();
				if (this.global_settings.resolution > this.export_max_resolution) {
					this.global_settings.resolution = 75;
					this.resolution_update++;
					this.calculate_export_definition(this.global_settings.resolution, 'radio');
					// console.log(this.$refs.resolution._.$forceUpdate())
				}
			} else {
				this.export_max_resolution = 2560;
			}

		},

		check_custom_resolution: function() {
			let resolution = this.$refs.custom_resolution.value;
			resolution = resolution.replace(".", "");
			resolution = resolution.replace(",", "");
			resolution = parseInt(resolution);

			let max = this.export_max_resolution;

			if (resolution < 1) {
				resolution = 1;
			} else if (resolution > max) {
				resolution = max;
			}
			this.custom_resolution = resolution;
			this.resolution = resolution;

			if (this.global_settings.resolution == 'custom') {
				this.calculate_export_definition(this.custom_resolution, 'custom');
			}
			
		},

		get_gpu_max_resolution: function() {
			let format_x = parseFloat(this.format_x);
			let format_y = parseFloat(this.format_y);

			if (format_x > format_y) {
				return Math.floor(this.gpu_max_size / (format_x/inch_to_mm));
			} else {
				return Math.floor(this.gpu_max_size / (format_y/inch_to_mm));
			}
		},
	},
};
</script>

<style scoped>
#export_panel {
	margin-left: -400px;
	width: 800px;
	height: auto;
}

#export_panel.processing *,
#export_panel.processing label {
	cursor: wait !important;
}

.file {
	padding: var(--small_padding);
	padding-bottom: 0.9rem;
}

.file,
.export_settings,
.warning_moire {
	border-bottom: 1px solid var(--dark_dark_grey);
}

.file > div {
	margin-top: 7px;
}

label[for="filename"] {
	display: block;
}

input#filename {
	vertical-align: top;
	position: relative;
	display: inline-block;
	width: 100%;
	border: 1px solid var(--dark_dark_grey);
	background-color: var(--light_light_grey);
	padding: var(--text_button_padding);
	line-height: 0.1rem;
	box-sizing: border-box;
	transition: var(--gui_transition);
	vertical-align: top;
	padding-top: 0.2rem;
}

input#filename:hover {
	background-color: var(--light_green);
}

#custom_resolution {
	position: absolute;
	bottom: 0.85rem;
	right: 1.1rem;
	padding-top:0.4rem;
	text-align: right;
	background-color: var(--light_light_grey);
	height:20px;
}

#custom_resolution > input {
	width:70px;
	border-top:none;
	border-left:none;
	border-right:none;
	border-bottom:none;
	background-color: var(--light_light_grey);
	right: 0.3rem;
	padding-bottom: 0.9rem;
}

#custom_resolution > * {
	height: 20px;
	display: inline-block;
	position: relative;
	bottom: 0;
	text-align: right;
}

#custom_resolution.hide {
	opacity: 0;
	pointer-events: none;
}

.export_settings {
	width:100%;
	display:grid;
	grid-template-columns: 1fr 1fr 1fr;
}

.export_settings > div {
	position: relative;
	border-right: 1px solid var(--dark_dark_grey);
}

.export_settings > div:last-child {
	border-right: none;
}

/*///////////////*/

.warning_moire {
	padding: var(--small_padding);
}

.warning_moire > label {
	position: relative;
	margin-left: 1.2rem;
	cursor: pointer;
}

.bottom_buttons {
	position: relative;
	height: 42px;
	width: 100%;
}

.bottom_buttons > div {
	position: absolute;
	bottom: 0;
	right: 0;
}

#export_panel #cancel,
#export_panel #save {
	position: relative;
	display: inline-block;
	margin-left: 10px;
	bottom: var(--block_padding);
	right: var(--block_padding);
}

.info_feeback {
	position: absolute;
	bottom: 0;
	left: 0;
	text-align: left;
	font-size: var(--very_small_text_size);
	line-height: var(--very_small_text_lh);
	padding: var(--small_padding);
}




input.checkbox {
	position: relative;
	cursor: pointer;
	left: var(--block_padding);
	-webkit-appearance: none;
	appearance: none;
	background-color: transparent;
	margin: 0;
	margin-top: 0.1rem;
	color: black;
	width: 0.8em;
	height: 0.8em;
	border: 1px solid var(--dark_dark_grey);
	border-radius: 50%;
	transform: translateY(0em);
	place-content: center;
	transition: all 0.2s ease-in-out;
	margin-top: 0.6rem;
	margin-right: 1.2rem;
	margin-left: -0.1rem;
}

input.checkbox::before {
	content: "";
	width: calc(0.8em * 0.75 - 1px);
	height: calc(0.8em * 0.75 - 1px);
	border-radius: 50%;
	transform: scale(0);
	box-shadow: inset 1em 1em black;
	transition: var(--gui_transition);
}

input.checkbox:checked::before  {
	transform: scale(1.5);
}

input.checkbox:hover {	background-color: var(--light_green);
}

input.checkbox:checked {
	background-color: var(--dark_dark_grey);
}

input.checkbox:hover::before {
	box-shadow: none;
}

label[for="adjust_angle"] {
	cursor:pointer;
}
</style>
