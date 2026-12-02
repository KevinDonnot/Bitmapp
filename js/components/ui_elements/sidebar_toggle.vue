<template>
	<div class="sidebar_toggle" :class="[side, collapsed ? 'collapsed' : '', hovered ? 'hovered' : '']" @click="$emit('toggle')" @mouseenter="set_hover(true)" @mouseleave="set_hover(false)"></div>
</template>

<script>
export default {
	props: ["side", "collapsed"],
	data() {
		return {
			hovered: false,
		};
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
	top: 50%;
	transform: translateY(-50%);
	width: calc(var(--circle_diameter) / 2);
	height: calc(var(--circle_diameter));
	background-color: var(--dark_grey);
	border: 1px solid var(--light_light_grey);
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
	background-size: 55%;
	background-repeat: no-repeat;
}

.sidebar_toggle.left {
	left: var(--sidebar_left_offset);
	border-radius: 0 var(--circle_diameter) var(--circle_diameter) 0;
	background-image:url('images/arrow_left.svg');
	border-left:none;
	background-position: 50% 50%;
}
.sidebar_toggle.left.collapsed {
	background-image:url('images/arrow_right.svg');
	background-position: 10% 50%;
}

.sidebar_toggle.right {
	right: var(--sidebar_right_offset);
	border-radius: var(--circle_diameter) 0 0 var(--circle_diameter);
	background-image:url('images/arrow_right.svg');
	border-right:none;
	background-position: 50% 50%;
}

.sidebar_toggle.right.collapsed {
	background-image:url('images/arrow_left.svg');
	background-position: 90% 50%;
}

.sidebar_toggle:hover,
.sidebar_toggle.hovered {
	background-color: var(--dark_dark_grey);
}
</style>
