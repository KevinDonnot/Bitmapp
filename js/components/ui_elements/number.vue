<template>

	<!-- EDITABLE NUMBER -->
	<span class="number" 
		contenteditable :id="id"
		v-on:mouseover="getFocus($event)"
		v-on:focus="getFocus($event)"
		v-on:paste="getFocus($event)"
		v-on:input="getFocus($event)"
		v-on:focusout="looseFocus($event)"
		v-on:mouseout="looseFocus($event)"
		@keyup.tab.prevent="looseFocus($event); disable($event)"
		@keyup.enter="looseFocus($event); disable($event)">
		{{ formatted_value }}
		 <!-- new Intl.NumberFormat(language, {maximumFractionDigits: 2}).format(value) -->
	</span>

	<!-- FOCUS BOX -->
	<div v-if="focus"
		class='numbers_hover light_shadow'
		:style="'width:'+this.focus_w+'px; left:'+this.focus_x+'px; top:'+this.focus_y+ 'px;'">
	</div>

</template>


<script>

export default {
	props: ["id", "value", "max_value", "min_value"],
	data() {
		return {
			language: language,
			focus: false,
			padding_left: 0,
			gui_base_height: 0,
			focus_x: 0,
			focus_y: 0,
			focus_w: 0
		}
	},
	computed: {
		formatted_value: function () {
			const value = String(this.value ?? "");
			const match = value.match(/^([^.,]*)([.,])?(.*)$/);
			if (!match[2]) return value;
			const separator = this.language == "FR" ? "," : ".";
			return match[1] + separator + match[3].replace(/[.,]/g, "");
		},
	},
	mounted: function() {
		// GET GLOBAL CSS VARIABLES
		var title = document.getElementById("title");
		this.padding_left = parseFloat(window.getComputedStyle(title, null).getPropertyValue('padding-left'))
		this.gui_base_height = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--gui_base_height'), 10);


		// CLEAR PASTED VALUES AND RETURNS
		$('[contenteditable]').on('paste', function(e) {
			var $self = $(this);
			setTimeout(function() { $self.html($self.text()); }, 0);
		}).on('keypress', function(e) {
			return e.which != 13;
		});

	},
	methods: {
		getFocus: function(event) {
			let box = event.target.getBoundingClientRect();
			let p_box = event.target.parentNode.getBoundingClientRect();
			this.focus_x = box.left - p_box.left - this.padding_left * 1.2;
			this.focus_y = box.top - p_box.top - this.gui_base_height / 2 - 1;
			this.focus_w = box.width + this.padding_left * 2.4;
			this.focus = true;


		},
		looseFocus: function(event) {

			let isFocused = (document.activeElement === event.target);
			//if (!isFocused) {
				let input = event.target.innerText;
				const parsed_input = this.parse_number(input);
				const current_value = this.parse_number(this.value);

				if (parsed_input != current_value) {
				//if (input != new Intl.NumberFormat(language, {maximumFractionDigits: 2}).format(this.value)) {

					/*input = input.replace(" ", "");
					if (this.language == "EN") {
						input = input.replace(",", "");	
					} else if (this.language == "FR") {
						input = input.replace(".", ",");	
					}*/
					input = parsed_input;
					//////////////////
					if (input > this.max_value) { // OVER MAX
						alert("La valeur maximale de ce champ est " + this.max_value + ".");
						this.$emit('change_value', this.max_value)
	
					} else if (input < this.min_value) { // UNDER MIN
						alert("La valeur minimale de ce champ est " + this.min_value + ".");
						this.$emit('change_value', this.min_value)
	
					} else if (isNaN(input)) { // NOT A NUMBER
						alert("NAN");
						this.$emit('change_value', this.value)
	
					} else { // THEN APPLY VALUE
						this.$emit('change_value', input)
					}
				} 

				// DISCARD FOCUS BOX
				this.focus = false;
				//event.target.blur()
			//}
		},
		disable: function(event) {
			// DISCARD FOCUS BOX
			this.focus = false;
			//event.target.blur();
			
		},
		parse_number: function (value) {
			let text = String(value).trim();
			const first_comma = text.indexOf(",");
			if (first_comma !== -1) {
				text = text.slice(0, first_comma + 1) + text.slice(first_comma + 1).replace(/,/g, "");
			}
			return parseFloat(text.replace(",", "."));
		}
	}
}
</script>

<style>

.numbers {
	position: absolute;
	left: var(--legend_width);
	height: var(--gui_base_height);
	padding: var(--small_padding);
	padding-left: 0px;
	top: 0px;
	
}

.number {
	position: absolute;
	right: 32px;
	z-index: 4;
	cursor: text;
	caret-color: transparent;
}

.number:focus {
	caret-color: auto;
}

.numbers_hover {
	position: absolute;
	height: calc(var(--gui_base_height) * 1.5);
	background-color: var(--dark_grey);
	border: var(--gui_border);
	border-color: var(--light_green);
	z-index: 3;
	pointer-events: none;
}

.unit {
	position: absolute;
	right: 0.75em;
	top: 0.75em;
	color: var(--grey_selected);
	font-size: var(--very_small_text_size);
	line-height: var(--very_small_text_lh);
	z-index: 1;
}

</style>