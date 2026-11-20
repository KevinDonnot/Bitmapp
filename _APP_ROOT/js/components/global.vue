<template>
	<batch></batch>
	<menubar></menubar>
	<screenbar ref="screenbar"></screenbar>
	<toolbar ref="toolbar"></toolbar>
	<views ref="views"></views>

	<splash_screen
		v-if="splash_screen"
		@hide_modal="splash_screen = false"
	></splash_screen>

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
import export_panel from "./modals/export_panel.vue";
import load_panel from "./modals/load_panel.vue";
import splash_screen from "./modals/splash_screen.vue";
import batch from "./batch.vue";

export default {
	components: {
		batch,
		menubar,
		screenbar,
		toolbar,
		views,
		splash_screen,
		load_panel,
		export_panel,
	},
	data() {
		return {
			skeleton: skeleton,
			splash_screen: false,
			load_panel: true,
			export_panel: false,
			dragging: false,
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
		}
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
