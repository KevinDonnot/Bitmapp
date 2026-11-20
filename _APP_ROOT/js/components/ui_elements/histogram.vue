<template>
	<div class="levels">
		<div class="levels_title">{{ translations.HISTOGRAM[language] }}</div>
		<svg id="levels_visualisation" xmlns="http://www.w3.org/2000/svg">
			<path :class="[skeleton == true ? 'hide' : 'curve']" :d="path_code" />
			<path :class="[skeleton == true ? 'curve' : 'hide']" :d="skeleton_path_code" />
			<ellipse class="debug curve_midpoint" cx="0" cy="0" rx="5" ry="5" />
			<ellipse class="debug curve_handle" cx="0" cy="0" rx="5" ry="5" />
		</svg>
		<canvas id="histogram_display" ref="histogram_display" :class="[skeleton == true ? 'hide' : '']"></canvas>
	</div>
</template>

<script>
export default {
	data() {
		return {
			skeleton:skeleton,
			translations: translations,
			language: language,
			path_code: "M0 0",
			skeleton_path_code: "M0 0",
			levels_lut: null,
		};
	},
	mounted: function () {
		let histogram_width = $("#levels_visualisation").width();
		let histogram_height = $("#levels_visualisation").height();
		this.skeleton_path_code ="M 0 "+histogram_height+" L "+histogram_width+" 0";


		emitter.on("update_lut", () => {
			let black = settings.global.levels_black;
			let white = settings.global.levels_white;
			let grey = settings.global.levels_grey;
			let black_offset = settings.global.levels_black_offset;
			let white_offset = settings.global.levels_white_offset;

			let x1 = normalize(black, 0, 255, 0, histogram_width);
			let y1 = normalize(black_offset, 0, 255, histogram_height, 0);
			let x2 = normalize(white, 0, 255, 0, histogram_width);
			let y2 = normalize(white_offset, 0, 255, 0, histogram_height);

			let mx = (x1 + x2) / 2;
			let my = (y1 + y2) / 2;

			let handle_x = normalize(grey, 0, 255, x1, x2);
			let handle_y = normalize(grey, 0, 255, y2, y1);

			// DRAW CURVE ON SVG
			this.path_code =
				"M 0 " +
				y1 +
				" L " +
				x1 +
				" " +
				y1 +
				" Q " +
				handle_x +
				" " +
				handle_y +
				" " +
				x2 +
				" " +
				y2 +
				" L " +
				histogram_width +
				" " +
				y2;

			// DEBUG HANDLE POINT
			// $("ellipse.curve_midpoint").attr({
			// 	"cx": mx,
			// 	"cy": my
			// });

			// $("ellipse.curve_handle").attr({
			// 	"cx": handle_x,
			// 	"cy": handle_y
			// });

			// PREPARE VALUES FOR LUT
			let b_x1 = normalize(black, 0, 255, 0, 1);
			let b_y1 = normalize(black_offset, 0, 255, 1, 0);
			let b_x2 = normalize(white, 0, 255, 0, 1);
			let b_y2 = normalize(white_offset, 0, 255, 0, 1);
			let b_handle_x = normalize(grey, 0, 255, b_x1, b_x2);
			let b_handle_y = normalize(grey, 0, 255, b_y2, b_y1);

			//////////////////////////////////
			//////////////////////////////////
			// INIT LUT
			// WILL CONTAIN THE 256 MULTIPLICATION COEFS
			// let levels_lut = [];
			if (this.levels_lut == null) this.levels_lut = new Uint8Array(256);
			let count = 0;

			// FILL LUT WITH BLACK STATIC VALUES
			for (var i = 0; i < black; i++) {
				this.levels_lut[count] = 255 - b_y1 * 255;
				count++;
			}

			// FILL LUT WITH BEZIER CALCULATION
			var steps = white - black;
			var step = 1 / steps;
			for (var i = 0; i < 1; i += step) {
				this.levels_lut[count] = 255 - Math.floor(bezier_y_from_x(i, b_y1, b_handle_y, b_handle_y, b_y2) * 255);
				count++;
			}

			// FILL LUT WITH WHITE STATIC VALUES
			for (var i = 0; i < 256 - white; i++) {
				this.levels_lut[count] = 255 - b_y2 * 255;
				count++;
			}

			settings.global.levels_lut = this.levels_lut;
		});

		////////////////////////////////////////////////////
		// GENERATE HISTORGRAM FROM SOURCE IMAGE
		emitter.on("prepare_histogram", (trigger) => {
			emitter.emit("update_lut");


			let canvas = new OffscreenCanvas(100, 100);
			let context = canvas.getContext("2d");
			let img = new Image();

			img.src = settings.image.histogram_source_blob;

			img.onload = () => {

				// DRAW IMAGE ON DATA CANVAS
				context.drawImage(img, 0, 0, canvas.width, canvas.height);

				// FOR EACH PIXEL, PUSH 1 IN THE APPROPRIATE LUMINOITY INDEX OF ARRAY
				let data = context.getImageData(0, 0, canvas.width, canvas.height).data;
				let values = new Array(256);
				values.fill(0);
				for (var i = 0; i < data.length; i += 4) {
					let luminosity = Math.ceil(data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11);
					values[luminosity]++;
				}
				let max = Math.max(...values);

				// DRAW ON DISPLAY CANVAS
				let canvas_display = this.$refs.histogram_display;
				let context_display = canvas_display.getContext("2d");
				context_display.clearRect(0, 0, canvas_display.width, canvas_display.height);
				let step = canvas_display.width / values.length;
				context_display.strokeStyle = window.getComputedStyle(document.body).getPropertyValue("--light_grey");
				context_display.lineWidth = step + 1;

				
				for (var i = 0; i < values.length; i++) {
					context_display.beginPath();
					context_display.moveTo(i * step, canvas_display.height);
					context_display.lineTo(i * step, canvas_display.height - values[i] * (canvas_display.height / max));
					context_display.stroke();
				}

				context.reset();
				canvas = null;
			};
		});
	},
	watch: {},
	methods: {},
};

function normalize(value, a, b, c, d) {
	value = (value - a) / (b - a);
	return c + value * (d - c);
}

function bezier_y_from_x(x, y1, y2, y3, y4) {
	// POSITIONS Y2 = Y3 FOR QUADRATIC BEZIER
	var y =
		Math.pow(1 - x, 3) * y1 +
		3 * Math.pow(1 - x, 2) * x * y2 +
		3 * (1 - x) * Math.pow(x, 2) * y3 +
		Math.pow(x, 3) * y4;
	return y;
}
</script>

<style scoped>
.levels {
	padding: var(--small_padding);
	position: relative;
	height: var(--histogram_height);
}

canvas#histogram_display,
svg#levels_visualisation {
	position: absolute;
	right: 0;
	top: 0;
	width: calc(var(--sidebar_left_width) - var(--legend_width) - 1px);
	height: calc(var(--histogram_height) - 1px);
	background-color: transparent;
}

svg#levels_visualisation {
	z-index: 3;
}

canvas#histogram_display {
	background-color: transparent;
	z-index: 2;
}

path.curve {
	stroke: var(--light_light_grey);
	stroke-dasharray: 2, 2;
	fill: transparent;
}

ellipse.debug {
	display: none;
}

.hide {
	display: none !important;
}
</style>
