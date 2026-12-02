<template>


	<div class="field radio_group">

		<div class="global_label">
			{{ label }}
			<div class="description" v-if="description" v-html="description"></div>
		</div>

		

		<div class="radio_blocs">
			<template v-for="value in all_values" :key="value.mode">

				<div class="radio_bloc"  :class="[black ? 'black_mode' : '', check_max_value(value.mode) ? '' : 'disabled']">
					<!-- <template v-if="check_max_value(value.mode)"> -->
						<label :for="id+'_'+value.mode">
							{{ value.label[language] }}
							<span class="label_detail" v-if="value.label_sup">
								{{ value.label_sup() }}
							</span>
						</label>
					
						<input type="radio" :class="{black_mode:black}" :id="id+'_'+value.mode" :name="id+'_'+value.mode" :value="value.mode" v-model="radio_value" v-on:change="$emit('change_value', radio_value)" />
					<!-- </template>	 -->
				</div>
			</template>
		</div>
	</div>


</template>




<script>
export default {
	props: ["id", "label", "all_values", "current_value", "max_value", "black", "description"],
	data() {
		return {
			language: language,
			radio_value: this.current_value,
			has_max_value: false,
			reload:0
		}
	},
	mounted: function () {
		if (this.max_value != undefined) {
			this.has_max_value = true;
			console.log("radio", this.max_value, this.all_values);
		}
		
	},

	methods: {
		check_max_value(value) {
			if (this.has_max_value) {
				if (Number.isFinite(value) && value < this.max_value) {
					return true;
				} else if (typeof value === 'string') {
					return true;
				} else {
					return false;
				}
			} else {
				return true;
			}
		}

	},
	computed: {
    },
}
</script>

<style scoped>
/*RADIO*/
.global_label {
	display: table-cell;
	min-width: var(--legend_width);
	vertical-align: top;
	padding: var(--small_padding);
}

.radio_blocs {
	display: table-cell;
	width: 100%;
	vertical-align: top;
}

.radio_bloc {
	position: relative;
	width: inherit;
	border-bottom: 1px solid var(--line_grey);
	height: var(--gui_base_height);
	color: black;
}


.radio_bloc.black_mode {
	color: var(--light_light_grey);
}

.radio_bloc.black_mode:hover {
	color: var(--light_green);
}


.radio_bloc + .radio_bloc,
.radio_bloc:first-child {
	border-bottom: 1px solid var(--light_grey);
}

.radio_bloc.black_mode + .radio_bloc.black_mode,
.radio_bloc.black_mode:first-child {
	border-bottom: 1px solid var(--line_grey);
}

.radio_bloc:last-child {
	border-bottom: none !important;
}

.radio_bloc>label {
	position: absolute;
	left: 0;
	width: 100%;
	padding: var(--small_padding);
	padding-left: 0;
	cursor: pointer;
}

.radio_bloc.disabled {
	opacity: 0.3;
	pointer-events: none;
}

.label_detail {
	opacity: 0.4;
}


.description {
	padding-top: 1em;
	font-size: var(--very_small_text_size);
	line-height: var(--very_small_text_lh);
}

.description::before {
	content: "—";
	display: block;
}


#export_panel .global_label {
	height:14rem;
	text-transform: uppercase;
}

#export_panel .global_label,
#export_panel .radio_blocs {
	display:block !important;
	padding: var(--small_padding);
}

#export_panel .description {
	font-size: var(--small_text_size);
	line-height: var(--small_text_lh);
	text-transform: none;
}

#export_panel .description::before {
	content: "";
	display: inline;
}




input[type="radio"] {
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
	margin: var(--small_padding);
	margin-right: 0;
	transform: translateY(0.1em);
	display: grid;
	place-content: center;
	transition: all 0.2s ease-in-out;
}

input[type="radio"]::before {
	content: "";
	width: calc(0.8em * 0.75 - 1px);
	height: calc(0.8em * 0.75 - 1px);
	border-radius: 50%;
	transform: scale(0);
	box-shadow: inset 1em 1em black;
	transition: var(--gui_transition);
}

input[type="radio"]:checked::before {
	transform: scale(1.5);
}

input[type="radio"]:hover {
	background-color: var(--light_green);
}

input[type="radio"]:checked:hover {
	background-color: var(--dark_dark_grey);
}

input[type="radio"]:hover::before {
	box-shadow: none;
}

input[type="radio"].black_mode {
	border: 1px solid var(--light_grey);
	color: var(--light_light_grey);
	background-color: var(--dark_grey);
}

input[type="radio"].black_mode::before {
	box-shadow: inset 1em 1em var(--light_light_grey);
}

input[type="radio"].black_mode:hover {
	background-color: var(--light_green);
}

.skeleton .radio_block.black_mode,
.skeleton .radio_bloc.black_mode + .radio_bloc.black_mode,
.skeleton .radio_bloc:first-child {
	border-bottom: 1px solid var(--light_grey);
	/*color: var(--light_light_grey);*/
	color: transparent;
}

.skeleton input {
	display: none !important;
}

</style>