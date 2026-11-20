(function() {
	return {
		slug: "jacquard",
		name: {
			"EN":"Jacquard",
			"FR":"Jacquard"
		},
		description:  {
			"EN":"",
			"FR":""
		},
		url_info: "",
		category: 2,
		shader: "trames/jacquard/jacquard.frag",
		is_timebased: false,
		maps: [{
			name: "jacquard",
			path: "trames/jacquard/images/jacquard_64x64.png"
		}, ],
		linearisation:[0,0,0,0,0,0,0,0,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,44,44,44,44,44,44,44,44,44,44,44,44,44,44,44,44,59,59,59,59,59,59,59,59,59,59,59,59,59,59,59,59,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,94,94,94,94,94,94,94,94,94,94,94,94,94,94,94,94,114,114,114,114,114,114,114,114,114,114,114,114,114,114,114,114,133,133,133,133,133,133,133,133,133,133,133,133,133,133,133,133,153,153,153,153,153,153,153,153,153,153,153,153,153,153,153,153,171,171,171,171,171,171,171,171,171,171,171,171,171,171,171,171,188,188,188,188,188,188,188,188,188,188,188,188,188,188,188,188,203,203,203,203,203,203,203,203,203,203,203,203,203,203,203,203,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,229,229,229,229,229,229,229,229,229,229,229,229,229,229,229,229,240,240],
		settings: [
			{
				label: {
					"EN":"Ruling",
					"FR":"Linéature"
				},
				slug: "ruling",
				type: "slider",
				min: 5,
				max: 180,
				value: 20,
				step: 5,
				unit: "lpi",
				uniform: "ruling",
				process_to_uniform: function(input) {
					return input
				}
			},
			{
				label: {
					"EN":"Direction",
					"FR":"Orientation"
				},
				slug: "orientation",
				type: "radio",
				value: 0,
				should_reset_buffer: true,
				all_values: [{
						mode: 0,
						label: {
							"EN":"horizontal",
							"FR":"horizontal"
						},
					},
					{
						mode: 1,
						label: {
							"EN":"vertical",
							"FR":"vertical"
						},
					}
				],
				uniform: "orientation",
				process_to_uniform: function(input) {
					return input;
				}
			}
		]
	}
})