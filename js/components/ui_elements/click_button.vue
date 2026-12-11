<template>

	<div :id="id" class="button" :class="{black_button:black}" @click="trigger_event(action)">
		{{ text }}
	</div>

</template>




<script>
export default {
	props: ["id", "text", "black", "action"],
	data() {
		return {
			black: (this.black === "true" || this.black === true)
		}
	},
	methods: {
		trigger_event: function(action) {
			emitter.emit(action)
		}
	}
}
</script>

<style>

.button {
	height: var(--gui_base_height);
	border-radius: var(--gui_base_height);
	padding: var(--text_button_padding);
	white-space: nowrap;
	transition: var(--gui_transition);
	cursor: pointer;
	text-transform: uppercase;
	font-size: var(--small_text_size);
	line-height: var(--small_text_lh);
	font-weight: bold;
}


/* COLORS */
.button {
	background-color: var(--light_light_grey);
	border: 1px solid var(--dark_dark_grey);
	color: var(--dark_dark_grey);
}

.button:hover {
	background-color: var(--light_green);
	border: 1px solid var(--light_green);
}

.black_button {
	background-color: var(--dark_dark_grey);
	color: var(--light_light_grey);
	height: var(--gui_base_height) ;
	border: 1px solid var(--dark_dark_grey);
}

.black_button:hover {
	color: var(--dark_dark_grey);
	background-color: var(--light_green);
	border: 1px solid var(--light_green);
}

</style>