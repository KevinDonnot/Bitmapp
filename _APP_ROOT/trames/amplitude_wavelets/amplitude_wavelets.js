(function() {
	return {
		slug: "amplitude_wavelets",
		name: {
			"EN":"Amplitude (wavelets)",
			"FR":"Amplitude (vaguelettes)"
		},
		description:  {
			"EN":"",
			"FR":""
		},
		url_info: "",
		category: 1,
		shader: "trames/amplitude_wavelets/amplitude_wavelets.frag",
		has_framebuffer:false,
		is_timebased: false,
		linearisation:[0,8,12,14,16,17,21,22,23,25,26,28,29,30,31,32,34,35,36,37,38,39,40,40,42,43,44,45,45,46,47,48,49,50,50,51,52,52,53,53,54,55,56,56,58,58,59,60,60,61,62,62,63,63,64,64,65,65,65,66,66,67,67,68,68,69,69,69,70,70,71,72,72,73,74,74,75,75,76,76,76,77,78,78,79,79,80,81,81,82,82,83,83,84,84,85,86,87,87,88,88,89,90,90,91,91,92,93,94,94,95,95,96,97,98,98,99,99,100,100,102,103,103,104,104,105,106,107,108,108,109,109,110,111,112,113,114,115,115,116,116,117,118,119,120,120,121,122,123,124,125,126,127,127,128,129,129,131,132,132,133,133,134,136,137,137,138,139,140,141,142,143,143,145,145,146,148,149,149,150,151,153,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,176,177,178,179,181,182,183,183,184,186,187,188,189,190,192,193,194,195,196,197,198,199,201,202,203,204,206,207,208,210,211,212,213,215,216,218,219,220,222,224,225,227,228,231,233,235,236,240,242,247,254],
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
				process_to_uniform: x => x
			},
			{
				label: {
					"EN":"Angle",
					"FR":"Angle"
				},
				slug: "angle",
				type: "slider",
				min: 0,
				max: 180,
				value: 45,
				step: 5,
				unit: "°",
				color_mode: "Gray",
				uniform: "angle",
				process_to_uniform: function(input) {
					return input * (Math.PI / 180);
				}
			},
			{
				label: {
					"EN":"Angle red",
					"FR":"Angle rouge"
				},
				slug: "angle_r",
				type: "slider",
				min: 0,
				max: 180,
				value: 15,
				step: 5,
				unit: "°",
				color_mode: "sRGB",
				uniform: "angle_r",
				process_to_uniform: function(input) {
					return input * (Math.PI / 180);
				}
			},
			{
				label: {
					"EN":"Angle green",
					"FR":"Angle vert"
				},
				slug: "angle_g",
				type: "slider",
				min: 0,
				max: 180,
				value: 45,
				step: 5,
				unit: "°",
				color_mode: "sRGB",
				uniform: "angle_g",
				process_to_uniform: function(input) {
					return input * (Math.PI / 180);
				}
			},
			{
				label: {
					"EN":"Angle blue",
					"FR":"Angle bleu"
				},
				slug: "angle_b",
				type: "slider",
				min: 0,
				max: 180,
				value: 75,
				step: 5,
				unit: "°",
				color_mode: "sRGB",
				uniform: "angle_b",
				process_to_uniform: function(input) {
					return input * (Math.PI / 180);
				}
			},
			{
				label: {
					"EN":"Angle cyan",
					"FR":"Angle cyan"
				},
				slug: "angle_c",
				type: "slider",
				min: 0,
				max: 180,
				value: 15,
				step: 5,
				unit: "°",
				color_mode: "CMYK",
				uniform: "angle_c",
				process_to_uniform: function(input) {
					return input * (Math.PI / 180);
				}
			},
			{
				label: {
					"EN":"Angle magenta",
					"FR":"Angle magenta"
				},
				slug: "angle_m",
				type: "slider",
				min: 0,
				max: 180,
				value: 45,
				step: 5,
				unit: "°",
				color_mode: "CMYK",
				uniform: "angle_m",
				process_to_uniform: function(input) {
					return input * (Math.PI / 180);
				}
			},
			{
				label: {
					"EN":"Angle yellow",
					"FR":"Angle jaune"
				},
				slug: "angle_y",
				type: "slider",
				min: 0,
				max: 180,
				value: 0,
				step: 5,
				unit: "°",
				color_mode: "CMYK",
				uniform: "angle_y",
				process_to_uniform: function(input) {
					return input * (Math.PI / 180);
				}
			},
			{
				label: {
					"EN":"Angle black",
					"FR":"Angle noir"
				},
				slug: "angle_k",
				type: "slider",
				min: 0,
				max: 180,
				value: 75,
				step: 5,
				unit: "°",
				color_mode: "CMYK",
				uniform: "angle_k",
				process_to_uniform: function(input) {
					return input * (Math.PI / 180);
				}
			}
		]
	}
})