<template>
</template>

<script>

export default {
	
	data() {
		return {
		};
	},
	mounted: function () {

		window.addEventListener("keydown", (e) => {
			if (e.key == "l") {

				// READ EXCEL FILE TO LIST FILES TO BE GENERATED
				let excel_data = [];
				let data_index = 0;

				let mode_LINEARISATION = false;

				(async() => {
				  
					//const url = "./_TO_PROCESS/linearisation_COMPIL.xls";
					const url = "./_TO_PROCESS/SPECIMEN_PUBLICATION.xls";
					//const url = "./_TO_PROCESS/chartes.xls";
					const workbook = XLSX.read(await (await fetch(url)).arrayBuffer());
					const worksheet = workbook.Sheets[workbook.SheetNames[0]];
					const data = XLSX.utils.sheet_to_json(worksheet);

					let index = 0;
					let max_index = 99999999999;

					for (const row of data) {

					  	if (index < max_index) {
						  	const export_settings = JSON.parse('{'+row.export_settings+'}');
						  	const screen_settings = JSON.parse('{'+row.screen_settings+'}');

						  	if (mode_LINEARISATION == false) {
						  		if (row.validation == "OK") {
							  		excel_data.push([row.file, row.algorithm, row.format_x, export_settings, screen_settings]);
							  		index++;
							  	}
						  	} else {
						  		if (row.file == "OK") {
							  		for (let i=0; i<256; i++) {
							  			let number = String(i).padStart(3, '0');
							  			excel_data.push(["grayscales/gray_"+number+".tif", row.algorithm, row.format_x, export_settings, screen_settings]);
							  			index++;
							  		}
						  		}
						  	}


						}
				  }
				  process_excel_data();
				})();

				// PROCESS ONE IMAGE AFTER THE OTHER
				const process_excel_data = async () => {
					// RESET EVERYTHING
					emitter.emit("show_load_panel");

					const row_data = excel_data[data_index];
					console.log(excel_data, row_data, data_index)
					this.output_image(row_data[0], row_data[1], row_data[2], row_data[3], row_data[4], function(output) {
						if (data_index < excel_data.length - 1) {
							data_index++;
							process_excel_data();
						}
					});
				}
				
			}
		});
	},

	methods: {

		//////////////////////
		output_image: function(file, algorithm, format_x, export_settings, screen_settings, callback) {
			let refs = this._.parent.refs;

			(async() => {
			    const response = await fetch("./_TO_PROCESS/" + file)
			    const blob = await response.blob()
			    const buffer = await new Response(blob).arrayBuffer();
				const image_data = new Uint8Array(buffer);
				emitter.emit("automate_start", image_data);
			})();

			///////////////////
			// STEP 1
			emitter.all.delete("automate_start");
			emitter.on("automate_start", (image_data) => {
				console.log("debut")
				settings.global.current_screen = algorithm;
				refs.load_panel._.data.loaded_images = 0;
				refs.load_panel._.data.files = [];
				refs.load_panel.process_file(image_data, file, false);
			});



			///////////////////
			// STEP 2
			emitter.all.delete("automate_apply_settings");
			emitter.on("automate_apply_settings", () => {

				refs.toolbar.set_format("format_x", format_x);

				for (const [key, value] of Object.entries(screen_settings)) {
					for (let setting of settings.screen.settings) {
						//console.log(key, value)
						if (setting.slug == key) {
							setting.value = value;
						}

						if (key.indexOf("levels") != -1) {
							settings.global[key] = value;
							console.log(settings.global);
						}
					}
				}
				//emitter.emit("update_lut");
				emitter.emit("update_settings", "all");
				if (settings.screen.has_framebuffer === undefined  || settings.screen.has_framebuffer == false) {
					emitter.emit("automate_image_has_calculated");
				}
			});

			///////////////////
			// STEP 3
			emitter.all.delete("automate_image_has_calculated");
			emitter.on("automate_image_has_calculated", () => {
				setTimeout(() => {
					this._.parent.data.export_panel = true; // WITH TIMEOUT PREVIOUSLY
				}, 100)
				
			});


			///////////////////
			// STEP 4
			emitter.all.delete("automate_save_image");
			emitter.on("automate_save_image", () => {
				refs.export_panel._.data.selected = export_settings.format;
				refs.export_panel.calculate_export_definition(export_settings.resolution);
				emitter.emit("save_image");
			});


			///////////////////
			// STEP 5
			emitter.all.delete("automate_final_callback");
			emitter.on("automate_final_callback", () => {
				callback();
			});

		}

	},
};
</script>

<!-- <style scoped></style> -->
