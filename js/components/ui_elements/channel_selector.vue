<template>
	<div class="field channel_group">
		<div class="global_label">{{ label }}</div>
		<div class="channel_blocs">
			<label
				v-for="(channel, index) in channels"
				:key="index"
				class="channel_bloc"
				:class="[black ? 'black_mode' : '', channel.visible ? '' : 'channel_off', is_locked(index) ? 'disabled' : '']"
			>
				<span class="channel_label">{{ channel.label }}</span>
				<input
					type="checkbox"
					class="channel_input"
					:id="id + '_' + index"
					:checked="channel.visible"
					:disabled="is_locked(index)"
					@change="toggle(index)"
				/>
				<img
					class="channel_icon"
					:src="asset_url(channel.visible ? 'images/channel_on_icon.svg' : 'images/channel_off_icon.svg')"
					alt=""
				/>
			</label>
		</div>
	</div>
</template>

<script>
export default {
	props: ["id", "label", "channels", "black"],
	methods: {
		visible_count: function () {
			return this.channels.filter((channel) => channel.visible === true).length;
		},
		is_locked: function (index) {
			return this.channels[index].visible === true && this.visible_count() === 1;
		},
		toggle: function (index) {
			if (this.is_locked(index)) return;
			const next = this.channels.map((channel) => channel.visible === true);
			next[index] = !next[index];
			this.$emit("change_value", next);
		},
	},
};
</script>

<style scoped>
.field.channel_group {
	background-color: var(--dark_grey);
	border-top: var(--gui_border);
	border-bottom: 1px solid var(--light_grey);
}

.global_label {
	display: table-cell;
	min-width: var(--legend_width);
	vertical-align: top;
	padding: var(--small_padding);
}

.channel_blocs {
	display: table-cell;
	width: 100%;
	vertical-align: top;
}

.channel_bloc {
	display: flex;
	align-items: center;
	justify-content: space-between;
	position: relative;
	width: 100%;
	height: var(--gui_base_height);
	border-bottom: 1px solid var(--line_grey);
	color: black;
	cursor: pointer;
	padding-right: var(--block_padding);
}

.channel_bloc.black_mode {
	color: var(--light_light_grey);
}

.channel_bloc.black_mode:hover {
	color: var(--light_green);
}

.channel_bloc.channel_off .channel_label,
.channel_bloc.channel_off .channel_icon {
	opacity: 0.4;
}

.channel_bloc.channel_off:hover .channel_label,
.channel_bloc.channel_off:hover .channel_icon {
	opacity: 1;
}

.channel_bloc:last-child {
	border-bottom: none;
}

.channel_label {
	padding: var(--small_padding);
	padding-left: 0;
	pointer-events: none;
}

.channel_input {
	position: absolute;
	opacity: 0;
	pointer-events: none;
}

.channel_icon {
	display: block;
	width: 18px;
	height: 18px;
	filter: invert(85%);
	pointer-events: none;
}

.channel_bloc:not(.disabled):hover .channel_icon {
	filter: brightness(0) saturate(100%) invert(98%) sepia(5%) saturate(2763%) hue-rotate(65deg) brightness(102%) contrast(101%);
}

.channel_bloc.disabled {
	pointer-events: none;
}

.skeleton .channel_input {
	display: none !important;
}
</style>
