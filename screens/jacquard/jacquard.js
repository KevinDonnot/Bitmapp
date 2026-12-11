(function() {
	return {
		slug: "jacquard",
		name: {
			"EN": "Jacquard",
			"FR": "Jacquard"
		},
		description: {
			"EN": "Pattern permutation inspired by Jacquard weaving",
			"FR": "Permutation de motifs inspirés d’armures de tissage Jacquard"
		},
		is_timebased: false,
		possible_moire: true,
		has_framebuffer: false,
		has_custom_pipeline: false,
		shader: "screens/jacquard/jacquard.frag",
		maps: [
			{
				name: "jacquard",
				path: "screens/jacquard/images/jacquard_64x64.png",
				minMag: "nearest"
			}
		],
		linearisation: [0,0,0,0,0,0,0,0,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,44,44,44,44,44,44,44,44,44,44,44,44,44,44,44,44,59,59,59,59,59,59,59,59,59,59,59,59,59,59,59,59,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,94,94,94,94,94,94,94,94,94,94,94,94,94,94,94,94,114,114,114,114,114,114,114,114,114,114,114,114,114,114,114,114,133,133,133,133,133,133,133,133,133,133,133,133,133,133,133,133,153,153,153,153,153,153,153,153,153,153,153,153,153,153,153,153,171,171,171,171,171,171,171,171,171,171,171,171,171,171,171,171,188,188,188,188,188,188,188,188,188,188,188,188,188,188,188,188,203,203,203,203,203,203,203,203,203,203,203,203,203,203,203,203,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,229,229,229,229,229,229,229,229,229,229,229,229,229,229,229,229,240,240],
		settings: [
			{
				label: {
					"EN": "Ruling",
					"FR": "Linéature"
				},
				slug: "ruling",
				type: "slider",
				min: 5,
				max: 180,
				value: 20,
				step: 5,
				unit: "lpi",
				uniform: "ruling",
				process_to_uniform: x => x
			},
			{
				label: {
					"EN": "Direction",
					"FR": "Orientation"
				},
				slug: "orientation",
				type: "radio",
				value: 0,
				all_values: [
					{
						mode: 0,
						label: {
							"EN": "Horizontal",
							"FR": "Horizontale"
						}
					},
					{
						mode: 1,
						label: {
							"EN": "Vertical",
							"FR": "Verticale"
						}
					}
				],
				should_reset_buffer: true,
				uniform: "orientation",
				process_to_uniform: x => x
			}
		]
	};
});
