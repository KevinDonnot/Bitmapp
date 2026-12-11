<template>


	<div class="field pattern_selector_group">

		<div class="global_label">
			{{ label }}
		</div>

		<div class="pattern_blocs">
			<div v-for="(pattern_value, key, index) in value"
				:key="index"
				:class="['pattern', pattern_value ? 'active' : '']"
				:style="'background-image:url(' + asset_url('./screens/macpaint/images/pattern_icons/'+key+'.png') + ');'"
				@click="trigger_event(key)">
			</div>
		</div>
	</div>


</template>




<script>
export default {
	props: ["id", "label", "value", "black"],
	data() {
		return {
			patterns_array: this.value
		}
	},
	mounted: function() {
		//console.log(this.patterns_array);
	},
	methods: {
		trigger_event: function(key) {
			if (this.value[key]) {
				this.value[key] = false;
			} else {
				this.value[key] = true;
			}
			this.$emit('change_value', this.value);
		}
	}
}
</script>

<style scoped>
/*PATTERN SELECTOR*/
.global_label {
	display: table-cell;
	min-width: var(--legend_width);
	vertical-align: top;
	padding: var(--small_padding);
}

.pattern_blocs {
	display: table-cell;
	width: 100%;
	vertical-align: top;
	padding-top: 0.4rem;
	padding-bottom: 0.1rem;
}

.pattern {
	width: 35px;
	height: 35px;
	display: inline-block;
	cursor: pointer !important;
	margin-left: 3px;
	margin-right: 3px;
	margin-top: 2px;
	margin-bottom: 2px;
	background-size: 50%;
	image-rendering: pixelated;
	background-blend-mode: multiply;
	background-color: white;
	border: 2px solid black;
	transition: var(--gui_transition);
}

.pattern:hover {
	background-color: var(--light_green);
	
	/*border: 3px solid green;*/
}

.pattern.active {
	background-color: var(--light_green);
}


</style>