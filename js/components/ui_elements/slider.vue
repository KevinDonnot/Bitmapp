<template>


	<div class="field slider" :id="id" :value="value" :min_value="min_value" :max_value="max_value" :step="step">
		<label> {{ label }}</label>
		<div class="range_track">
			<div class="range_control"
				:style="'left:'+range_x_pos+'px;'">
				{{ process_value(slider_value) }}
			</div>
		</div>

		<div v-if="unit != 'false'" class="unit">
			{{ unit }}
		</div>
	</div>


</template>




<script>
export default {
	props: ["id", "label", "value", "min_value", "max_value", "step", "unit"],
	data() {
		return {
			slider_value: this.value,
			range_x_pos: 0
		}
	},
	mounted: function() {
		let $range_control = $('#' + this.id).children(".range_track").children(".range_control");
		let $range_track = $('#' + this.id).children(".range_track");

		let current = this;

		this.update_range_x_pos();

		// RECALCULATE POSITION AFTER WINDOW RESIZE (debounced in views.vue)
		this.window_resized_handler = () => {
			current.update_range_x_pos();
		};
		emitter.on("window_resized", this.window_resized_handler);

		// INIT DRAGGABLE
		$range_control.draggable({
			axis: "x",
			containment: "parent",
			scroll: false,
			start: function(event) {
				event.target.classList.add("shadow");
			},
			drag: function(event) {
				let track_rect = $range_track[0].getBoundingClientRect();
				let control_rect = event.target.getBoundingClientRect();
				let x_pos = control_rect.left - track_rect.left;
				let max_x = track_rect.width - control_rect.width;
				let min = parseFloat(current.min_value);
				let max = parseFloat(current.max_value);
				let step = parseFloat(current.step);
				let final_value = Math.round(normalize(x_pos, 0, max_x, min, max));

				if (step != 1) {
					final_value = Math.ceil(final_value / step) * step;
				}
				current.slider_value = final_value;
				current.$emit('change_value', current.slider_value);
			},
			stop: function(event) {
				event.target.classList.remove("shadow");
				current.$emit('change_value', current.slider_value);
			}
		});

	},
	unmounted: function() {
		if (this.window_resized_handler) {
			emitter.off("window_resized", this.window_resized_handler);
		}
	},
	watch: {
		value: function(new_value) {
			this.slider_value = this.clamp_value(new_value);
			this.update_range_x_pos();
		},
		min_value: function() {
			this.slider_value = this.clamp_value(this.slider_value);
			this.update_range_x_pos();
		},
		max_value: function() {
			this.slider_value = this.clamp_value(this.slider_value);
			this.update_range_x_pos();
		},
		step: function() {
			this.update_range_x_pos();
		},
	},
	methods: {
		clamp_value: function(value) {
			let min = parseFloat(this.min_value);
			let max = parseFloat(this.max_value);
			value = parseFloat(value);
			if (isNaN(value)) value = min;
			return Math.min(Math.max(value, min), max);
		},
		update_range_x_pos: function() {
			let min = parseFloat(this.min_value);
			let max = parseFloat(this.max_value);
			let $range_track = $('#' + this.id).children(".range_track");
			let $range_control = $range_track.children(".range_control");
			let track_width = $range_track.width();
			let control_width = $range_control.outerWidth();
			let max_x = track_width - control_width;
			if (max_x > 0) {
				this.range_x_pos = normalize(parseFloat(this.slider_value), min, max, 0, max_x);
			}
		},
		process_value: function(value) {
			if (value >= 1000) {
				return value/1000+' k'
			} else {
				return value;
			}
		},
	}
}


function normalize(value, a, b, c, d) {
	value = (value - a) / (b - a);
	return c + value * (d - c);
}

</script>

<style scoped>
.slider {
	position: relative;
	height: var(--gui_base_height);
}

.slider>label {
	display: inline-block;
	padding: var(--small_padding);
	width: var(--legend_width);
	vertical-align: top;
}

.range_track {
	position: absolute;
	height: var(--gui_base_height);
	left: var(--legend_width);
	right: 0px;
	top: 0px;
	z-index: 2;
}

.range_control {
	position: absolute;
	top: -1px;
	width: 3em;
	height: calc(var(--gui_base_height) + 1px);
	padding: var(--number_button_padding);
	padding-left: 0;
	padding-right: 0;
	border-radius: var(--gui_base_height);
	transition: var(--gui_transition);
	cursor: pointer;
	background-color: var(--dark_grey);
	border: var(--gui_border);
	z-index: 2;
	text-align: center;
	/*opacity: 0;*/
}

.range_control:hover {
	color: var(--light_green);
	border: 1px solid var(--light_green);
}

.unit {
	position: absolute;
	right: 0.75em;
	top: 0.69em;
	color: var(--grey_selected);
	font-size: var(--very_small_text_size);
	line-height: var(--very_small_text_lh);
	z-index: 1;
}

.skeleton .range_control {
	display: none;
	border: none !important;
}

</style>