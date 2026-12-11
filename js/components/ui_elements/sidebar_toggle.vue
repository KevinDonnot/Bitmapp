<template>
	<div class="sidebar_toggle" :class="[side, collapsed ? 'collapsed' : '', hovered ? 'hovered' : '']" @click="$emit('toggle')" @mouseenter="set_hover(true)" @mouseleave="set_hover(false)">
		<svg class="sidebar_toggle_arrow" :class="{ flipped: arrow_flipped }" viewBox="0 0 590.7 551.6" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
			<path d="M314.9,0l-51.5,51.5l187.8,187.9H0v72.8h451.2L263.4,500.1l51.5,51.5l275.8-275.8L314.9,0z" fill="currentColor"/>
		</svg>
	</div>
</template>

<script>
export default {
	props: ["side", "collapsed"],
	data() {
		return {
			hovered: false,
		};
	},
	computed: {
		arrow_flipped() {
			return (this.side === "left" && !this.collapsed) || (this.side === "right" && this.collapsed);
		},
	},
	mounted: function () {
		emitter.on("sidebar_hover", (data) => {
			if (data.side == this.side) {
				this.hovered = data.active;
			}
		});
	},
	methods: {
		set_hover: function (active) {
			this.hovered = active;
			emitter.emit("sidebar_hover", { side: this.side, active: active });
		},
	},
};
</script>

<style>
.sidebar_toggle {
	--circle_diameter: 30px;
	position: fixed;
	top: var(--menu_bar_height);
	width: calc(var(--circle_diameter) / 2);
	height: calc(var(--circle_diameter));
	color: var(--light_light_grey);
	display: flex;
	align-items: center;
	justify-content: center;
	cursor: pointer;
	z-index: 3;
	pointer-events: auto;
	transition: var(--gui_transition), left var(--sidebar_transition), right var(--sidebar_transition);
	font-size: var(--small_text_size);
	line-height: 1;
	mix-blend-mode: difference;
}

.sidebar_toggle.left {
	left: calc(var(--sidebar_left_offset) + 10px);

}

.sidebar_toggle.right {
	right: calc(var(--sidebar_right_offset) + 10px);
}

.sidebar_toggle.hovered {
	color: var(--light_green);
	mix-blend-mode: normal;
}

.sidebar_toggle.hovered .sidebar_toggle_arrow path {
	filter: none;
}

.sidebar_toggle_arrow {
	width: 100%;
	height: 100%;
	display: block;
	pointer-events: none;
}

.sidebar_toggle_arrow.flipped {
	transform: scaleX(-1);
}

.sidebar_toggle_arrow path {
	filter: invert(1);
}
</style>
