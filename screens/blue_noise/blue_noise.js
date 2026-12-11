(function() {
	return {
		slug: "blue_noise",
		name: {
			"EN": "Blue noise",
			"FR": "Bruit bleu"
		},
		description: {
			"EN": "Digital noise with an irregular yet uniform distribution, without global density variation",
			"FR": "Bruit numérique à la répartition irrégulière mais homogène, sans variation de densité globale"
		},
		is_timebased: false,
		possible_moire: false,
		has_framebuffer: false,
		has_custom_pipeline: false,
		shader: "screens/blue_noise/blue_noise.frag",
		maps: [
			{
				name: "mask",
				path: "screens/blue_noise/images/blue_noise.png",
				minMag: "nearest"
			}
		],
		linearisation: [0,6,12,17,21,24,28,32,34,37,38,39,40,42,43,43,44,45,46,47,48,49,49,50,51,51,53,53,54,55,56,56,57,58,59,60,61,62,63,63,64,65,66,66,67,68,69,69,70,71,72,72,73,74,75,75,76,77,78,78,79,79,80,81,82,83,84,84,85,86,86,87,88,88,89,90,90,91,92,93,93,94,94,95,96,96,97,98,99,99,100,100,101,102,102,103,103,104,104,105,106,107,107,108,109,109,110,111,111,112,113,113,114,115,115,116,117,117,118,119,119,119,120,120,120,121,122,122,124,124,125,125,126,126,127,128,129,129,130,130,131,132,132,133,134,134,135,135,136,137,137,138,139,140,140,141,142,142,143,144,144,145,146,146,147,148,148,149,150,151,151,152,153,153,154,154,155,156,156,157,158,159,159,160,160,161,162,163,163,164,165,166,167,167,168,169,169,170,171,172,173,173,174,175,176,176,177,178,179,180,181,181,182,183,184,185,186,187,187,188,189,189,190,191,192,193,194,194,195,196,197,198,199,199,200,201,202,203,204,205,206,206,208,209,209,210,212,213,216,218,222,228,231,239,244,255],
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
			}
		]
	};
});
