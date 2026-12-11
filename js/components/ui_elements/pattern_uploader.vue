<template>
	<div class="field pattern_uploader_group">
		<div class="global_label">{{ translations.LIBRARY[language] }}</div>

		<div class="pattern_upload_blocs">
			<div
				class="pattern_upload_bloc"
				v-for="(pattern, pattern_index) in custom_pattern_set"
				:key="pattern_index"
				:class="{ black_mode: black }"
				@click="remove_pattern(pattern_index)"
			>
				<img class="pattern_preview" :src="pattern.blob" />
				<div class="pattern_filename">
					<span>{{ pattern.filename }}</span>
				</div>
				<img class="trash" :src="asset_url('images/trash.svg')" />
				<div class="pattern_gray" v-html="calculate_pattern_range(pattern_index)"></div>
			</div>
			<input
				id="pattern-input"
				accept=".png,.jpeg,.jpg,.gif"
				type="file"
				@change="add_patterns($event)"
				multiple
				hidden
			/>
			<label for="pattern-input" class="add_pattern">{{ translations.ADD_PATTERN[language] }}<div class="plus">+</div></label>
		</div>
	</div>
</template>

<script>
export default {
	props: ["id", "label", "custom_pattern_set", "black", "description"],
	data() {
		return {
			translations: translations,
			language: language,
			accepted_types: ["image/tiff", "image/png", "image/jpeg", "image/gif"],
			todo: 0,
		};
	},
	methods: {
		calculate_pattern_range: function (pattern_index) {
			let increment = 100 / this.custom_pattern_set.length;
			let start = pattern_index * increment;
			let end = start + increment;
			start = Math.round(start);
			end = Math.round(end);
			if (start == 0) {
				start = " 0";
			}
			return "<span class='tabular'>" + start + "</span> → <span class='tabular'>" + end + "</span> %";
		},

		remove_pattern: function (index) {
			this.custom_pattern_set.splice(index, 1);
			this.create_atlas_canvas();
			//console.log(event);
		},

		add_patterns: function (event) {
			let mimes = [];
			let files = [];
			// IMAGE DROP
			if (event.type == "change") {
				files = event.target.files;
			} else if (event.type == "drop") {
				files = event.dataTransfer.files;
			}

			this.todo = files.length;

			let accepted_types = Object.values(this.accepted_types);

			let all_accepted = true;
			for (const file of files) {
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
				if (files.length == 1) {
					alert(
						"Le format de l’image envoyée n'est pas compatible. Merci de choisir une image au format PNG, JPEG ou GIF.",
					);
				} else {
					alert(
						"Le format d’une des images envoyées n'est pas compatible. Merci de choisir une image au format PNG, JPEG ou GIF.",
					);
				}
			}

			for (const file of files) {
				const reader = new FileReader();
				reader.onload = (read_event) => {
					const array = new Uint8Array(read_event.target.result);
					this.process_file(array, file.name);
				};
				reader.readAsArrayBuffer(file);
			}
		},

		process_file: function (byte_array, filename) {
			const imagick = window["magick-wasm"];

			imagick.ImageMagick.read(byte_array, async (image) => {
				let width = image.width;
				let height = image.height;
				image.hasAlpha = false;
				image.colorSpace = imagick.ColorSpace.Gray;
				let data;

				// GENERATE HD ARRAY FOR PROCESSING
				await image.getPixels((pixels) => {
					data = pixels.toByteArray(0, 0, width, height, "rgb");
				});

				let pattern_blob;
				if (width > height) {
					image.resize(0, 256);
				} else {
					image.resize(256, 0);
				}
				image.threshold(new imagick.Percentage(50));
				image.crop(256, 256, 5); // 5 = GRAVITY: CENTER

				await image.write(imagick.MagickFormat.Png, (data) => {
					const blob = new Blob([data], { type: "image/png" });
					pattern_blob = URL.createObjectURL(blob);
				});

				// RESIZE TO 1 BY 1 PIXEL TO GET AVERAGE VALUE
				let gray_value;
				image.resize(1, 1);
				await image.getPixels((pixels) => {
					gray_value = pixels.getPixel(0, 0);
				});

				let pattern_file = { filename: filename, blob: pattern_blob, gray_value: gray_value[0] };
				this.custom_pattern_set.push(pattern_file);

				this.todo--;

				if (this.todo == 0) {
					this.create_atlas_canvas();
				}

				image.dispose();
			});
		},

		create_atlas_canvas: function () {
			// SORT ALL PATTERNS FROM LIGHT TO DARK
			this.custom_pattern_set.sort((a, b) => {
				const gray_valueA = a.gray_value;
				const gray_valueB = b.gray_value;
				if (gray_valueA < gray_valueB) {
					return 1;
				}
				if (gray_valueA > gray_valueB) {
					return -1;
				}
				return 0;
			});

			let canvas = document.createElement("canvas");
			let n_patterns = this.custom_pattern_set.length;
			let square_size = Math.ceil(Math.sqrt(n_patterns)); // NEAREST SQUARE
			canvas.width = square_size * 256;
			canvas.height = square_size * 256;
			let context = canvas.getContext("2d");
			context.fillStyle = "white";
			context.fillRect(0, 0, canvas.width, canvas.height);

			let drawn_images = 0;
			for (let i = 0; i < this.custom_pattern_set.length; i++) {
				let img = new Image();
				img.src = this.custom_pattern_set[i].blob;

				img.onload = () => {
					let x = Math.floor(i % square_size);
					let y = Math.floor(i / square_size);
					context.drawImage(img, x * 256, canvas.width - y * 256 - 256);
					URL.revokeObjectURL(this.custom_pattern_set[i].blob);
					drawn_images++;

					if (drawn_images == n_patterns) {
						// DEBUG IMAGE DOWNLOAD TO CHECK IF ATLAS GENERATION IS GOOD
						//window.location.href = canvas.toDataURL("image/png").replace("image/png", "image/octet-stream")
						canvas.toBlob((blob) => {
							if (this.atlas_blob_url != undefined) {
								URL.revokeObjectURL(this.atlas_blob_url);
							}
							const url = URL.createObjectURL(blob);
							this.atlas_blob_url = url;
							settings.screen.load_custom_patterns(url, n_patterns);
						});
					}
				};
			}
		},
	},
};
</script>

<style scoped>
/*PATTERN UPLOADER*/

.global_label {
	display: table-cell;
	min-width: var(--legend_width);
	vertical-align: top;
	padding: var(--small_padding);
}

.pattern_upload_blocs {
	display: table-cell;
	width: 100%;
	vertical-align: top;
	color: var(--light_light_grey);
}

.pattern_upload_bloc:hover,
.add_pattern:hover {
	color: var(--light_green);
}

.pattern_upload_bloc,
.add_pattern {
	position: relative;
	vertical-align: top;
	width: inherit;
	border-bottom: 1px solid var(--line_grey);
	/*height: var(--gui_base_height);*/
	/*padding: var(--small_padding);*/
	padding-left: 0;
}

label.add_pattern {
	height: var(--gui_base_height);
	text-align: left;
	cursor: pointer;
	padding: var(--small_padding);
	padding-left: 0px;
	padding-right: 7px;
	display: flex;
	white-space: nowrap;
}

label.add_pattern > div.plus {
	display:inline-block;
	width: 100%;
	text-align: right;
	font-size:20px;
}






span.plus {
	padding-right: 15px;
	font-size: 20px;
	padding-left: 10px;
}

.pattern_upload_bloc {
	display: flex;
	cursor: pointer;
	height: var(--gui_base_height);
}

span.tabular {
	display: inline;
	height: auto;
	font-variant-numeric: tabular-nums;
	font-size: var(--very_small_text_size);
	line-height: var(--very_small_text_lh);
}

.pattern_upload_bloc > img {
	width: var(--gui_base_height);
	height: var(--gui_base_height);
}
img.trash {
	width: 140px;
	display: none;
}

.pattern_upload_bloc:hover .trash {
	display: block;
}

.pattern_upload_bloc:hover .pattern_gray {
	display: none;
}

.pattern_filename {
	width: 10.5rem;
	white-space: nowrap;
	text-overflow: ellipsis;
	overflow: hidden;
	padding: var(--small_padding);
}

.pattern_gray {
	padding: var(--small_padding);
	padding-left: 0;
	padding-right: 0;
	text-align: right;
	white-space: nowrap;
	width: 70px;
}

.pattern_filename,
.pattern_gray {
	font-size: var(--very_small_text_size);
	line-height: var(--very_small_text_lh);
}

.pattern_upload_bloc > * {
	/*border:1px solid red;*/
}

/*
.pattern_uploader_group {
	margin-left: var(--legend_width);
	padding: var(--small_padding);
	padding-left:0;
}*/
</style>
