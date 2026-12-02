<template>
	<div id="ruler">
		<svg id="ruler_grad" xmlns="http://www.w3.org/2000/svg"></svg>
	</div>
</template>

<script>
export default {
	props: ["origin", "image_w", "format_x", "scale"],

	data() {
		return {
			ruler_w: 0,
		};
	},


	updated: function () {
		this.ruler_w = $("#ruler_grad").width();
		let screen_to_print = this.format_x / this.image_w;
		screen_to_print /= this.scale;

		// MM TO INCH 
		//screen_to_print /= 2.54;

		// FIND RIGHT SCALE
		let zeros = Math.floor(Math.log10(this.format_x / this.scale));
		let increment = Math.pow(10, zeros);
		let decimals = 0;
		if (increment == 0.1) {
			decimals = 1;
		}
		if (increment == 0.01) {
			decimals = 2;
		}
		if (increment == 0.001) {
			decimals = 3;
		}

		//////////////////////////////////
		//////////////////////////////////

		let svg_code = "";

		// CHECK POSITIVE NUMBERS
		for (var i = 0; i < this.ruler_w*2 / increment; i++) {
			let x = this.origin + (i * increment) / screen_to_print;
			//console.log(x)
			if (x < this.ruler_w*2 && x > -increment / screen_to_print) {
				svg_code += this.draw_grad(x, i, increment, screen_to_print, decimals);
			}
		}

		// CHECK NEGATIVE NUMBERS
		if (this.origin > 0) {
			let x = this.origin;
			let counter = -1;
			x -= increment / screen_to_print;

			while (x > -increment / screen_to_print) {
				svg_code += this.draw_grad(x, counter, increment, screen_to_print, decimals);
				x -= increment / screen_to_print;
				counter--;
			}
		}

		$("#ruler_grad").html(svg_code);
	},
	methods: {
		draw_grad: function (x, i, increment, screen_to_print, decimals) {
			let output = "";
			let x_out = x.toFixed(1);
			//x = x.toFixed(1);
			output += '<line x1="' + x_out + '" y1="0" x2="' + x_out + '" y2="10" />';
			for (var j = 1; j < 10; j++) {
				output +=
					'<line x1="' +
					(x + (j * increment) / screen_to_print / 10).toFixed(1) +
					'" y1="0" x2="' +
					(x + (j * increment) / screen_to_print / 10).toFixed(1) +
					'" y2="5" />';
			}
			output += '<text x="' + x_out + '" y="20" class="grad">' + (i * increment).toFixed(decimals) + "</text>";
			return output;
		},

		/*resize(e) {
			this.ruler_w = $("#ruler_grad").width();
			this.$forceUpdate();
		}*/
	},
};
</script>

<style>
#ruler {
	position: absolute;
	bottom: 0px;
	width: 100%;
	height: var(--gui_base_height);
	border-top: var(--gui_border);
	background-color: var(--dark_grey);
	color: var(--light_grey);
	z-index: 2;
}

#ruler_grad {
	position: absolute;
	bottom: 0px;
	width: 100%;
	left: 0;
	height: var(--gui_base_height);

}

line {
	stroke: var(--light_grey);
}

text.grad {
	text-anchor: middle;
	font: normal 11px sans-serif;
	fill: var(--light_grey);
}

/*.skeleton {
	opacity: 0;
}*/
</style>
