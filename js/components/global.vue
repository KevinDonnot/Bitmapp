<template>
	<batch></batch>
	<menubar></menubar>
	<screenbar ref="screenbar"></screenbar>
	<toolbar ref="toolbar"></toolbar>
	<views ref="views"></views>
	<sidebar_toggle v-if="!skeleton" side="left" :collapsed="left_collapsed" @toggle="toggle_left_sidebar"></sidebar_toggle>
	<sidebar_toggle v-if="!skeleton" side="right" :collapsed="right_collapsed" @toggle="toggle_right_sidebar"></sidebar_toggle>

	<export_panel
		v-if="export_panel"
		ref="export_panel"
		@hide_modal="export_panel = false"
	></export_panel>

	<load_panel
		v-if="load_panel"
		ref="load_panel"
		@hide_modal="load_panel = false"
	></load_panel>

	<!-- GLOBAL DROP ZONE -->
	<div class="image_drop" v-if="dragging"></div>
	<input required ref="open_file" type="file" id="open_file" name="open_file" @change="open_file($event)" multiple>


</template>

<script>
import menubar from "./menubar.vue";
import screenbar from "./screenbar.vue";
import toolbar from "./toolbar.vue";
import views from "./views.vue";
import sidebar_toggle from "./ui_elements/sidebar_toggle.vue";
import export_panel from "./modals/export_panel.vue";
import load_panel from "./modals/load_panel.vue";
import batch from "./batch.vue";

export default {
	components: {
		batch,
		menubar,
		screenbar,
		toolbar,
		views,
		sidebar_toggle,
		load_panel,
		export_panel,
	},
	data() {
		return {
			skeleton: skeleton,
			load_panel: true,
			export_panel: false,
			dragging: false,
			left_collapsed: false,
			right_collapsed: false,
		};
	},
	mounted: function () {

		emitter.on("open_image", (trigger) => {
			this.$refs.open_file.click();
		});

		emitter.on("show_export_panel", (trigger) => {
			this.export_panel = true;
		});

		emitter.on("show_load_panel", (trigger) => {
			emitter.emit("clear_engines");
			this.skeleton = true;
			this.load_panel = true;
			this.$forceUpdate();
		});

		emitter.on("init_view", (trigger) => {
			if (trigger != "resize") {
				this.skeleton = false;
			}
		});

		emitter.on("sidebar_state", (data) => {
			if (data.side === "left") {
				this.left_collapsed = data.collapsed;
			} else if (data.side === "right") {
				this.right_collapsed = data.collapsed;
			}
		});

		document.addEventListener("dragover", (event) => {
			event.preventDefault();
			this.dragging = true;
		});

		document.addEventListener("dragleave", (event) => {
			event.preventDefault();
			this.dragging = false;	  
		});

		document.addEventListener("drop", (event) => {
			event.preventDefault();

			emitter.emit("show_load_panel");
			this.$nextTick(() => { 
				let refs = this._.refs;
				refs.load_panel.file_input(event);
				this.dragging = false;
			});
			

		});
		
		
	},

	created: function () {
		
	},
	computed: function () {},
	methods: {
		open_file: function (event) {
			emitter.emit("show_load_panel");
			this.$nextTick(() => { 
				let refs = this._.refs;
				refs.load_panel.file_input(event);
			});
		},
		toggle_left_sidebar: function () {
			if (this.$refs.screenbar) {
				this.$refs.screenbar.toggle_sidebar();
			}
		},
		toggle_right_sidebar: function () {
			if (this.$refs.toolbar) {
				this.$refs.toolbar.toggle_sidebar();
			}
		},
	},
};
</script>

<style scoped>
	
	.image_drop {
		position: absolute;
		top:0px;
		left:0px;
		bottom:0px;
		right:0px;
		z-index:99999;
		background-color: white;
		opacity: 0.5;
		pointer-events: none;
	}

	#open_file {
		display: none;
	}

</style>
