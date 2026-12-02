<template>

	<div class="field checkbox_field">
		<label :for="id">{{ label }}</label>
		<input class="checkbox" type="checkbox" :id="id" :name="id" :class="{black_mode:black}" v-model="value" v-on:change="$emit('change_value', value)" />

		<div class="checkbox_feedback" v-if="text_feedback == true">
			<template v-if="value == true">
				{{ translations.ENABLED[language] }}
			</template>
			<template v-else>
				{{ translations.DISABLED[language] }}
			</template>
		</div>
	</div>

</template>



<script>
export default {
	props: ["id", "label", "value", "black", "text_feedback"],
	data() {
		return {
			translations: translations,
			language: language,
			value: (this.value === "true" || this.value === true)
		}
	},
	methods: {
		
	}
}
</script>



<style scoped>
/*RADIO*/
.checkbox_field {
	position: relative;
	height: var(--gui_base_height);
	padding: var(--text_button_padding);
}

.checkbox_field > label {
	position: absolute;
	width: var(--sidebar_left_width);
	cursor: pointer;
}

input.checkbox {
	top: 8px;
}

.checkbox_feedback {
	font-size: var(--very_small_text_size);
	padding: var(--text_button_padding);
	position: absolute;
	right: 20px;
	top: 2px;
	pointer-events: none;
}


input.checkbox {
	position: absolute;
	cursor: pointer;
	right: var(--block_padding);
	/* Add if not using autoprefixer */
	-webkit-appearance: none;
	/* Remove most all native input styles */
	appearance: none;
	/* For iOS < 15 */
	background-color: var(--light_light_grey);
	/* Not removed via appearance */
	margin: 0;

	color: black;
	width: 0.8em;
	height: 0.8em;
	border: 1px solid var(--dark_dark_grey);
	border-radius: 50%;
	transform: translateY(0em);
	display: grid;
	place-content: center;
	transition: all 0.2s ease-in-out;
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

input.checkbox:hover {
	background-color: var(--light_green);
}

input.checkbox:checked:hover {
	background-color: var(--dark_dark_grey);
}

input.checkbox:hover::before {
	box-shadow: none;
}

input.checkbox.black_mode {
	border: 1px solid var(--light_light_grey);
	background-color: var(--dark_grey);
}

input.checkbox.black_mode:hover {
	background-color: var(--light_green);
}

input.checkbox.black_mode::before {
	box-shadow: inset 1em 1em var(--light_light_grey);
}

.skeleton input {
	display: none !important;
}


</style>