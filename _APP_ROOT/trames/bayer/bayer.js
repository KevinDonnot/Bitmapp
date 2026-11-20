(function() {
	return {
		slug: "bayer",
		name: {
			"EN":"Bayer",
			"FR":"Bayer"
		},
		description:  {
			"EN":"",
			"FR":""
		},
		url_info: "",
		category: 3,
		shader: "trames/bayer/bayer.frag",
		linearisation:[0,0,0,3,3,3,3,7,7,7,7,11,11,11,11,11,15,15,15,15,19,19,19,19,23,23,23,27,27,27,27,31,31,31,31,35,35,35,35,39,39,39,39,42,42,42,42,46,46,46,46,50,50,50,50,54,54,54,54,58,58,58,58,62,62,62,62,62,66,66,66,66,70,70,70,70,73,73,73,73,77,77,77,77,81,81,81,81,85,85,85,89,89,89,89,93,93,93,93,97,97,97,97,101,101,101,101,105,105,105,105,109,109,109,109,112,112,112,116,116,116,116,120,120,120,120,124,124,124,124,124,128,128,128,128,132,132,132,132,136,136,136,136,140,140,140,140,144,144,144,144,147,147,147,151,151,151,151,155,155,155,155,159,159,159,159,163,163,163,163,167,167,167,167,171,171,171,171,175,175,175,175,179,179,179,179,182,182,182,182,186,186,186,186,190,190,190,190,190,194,194,194,194,198,198,198,198,202,202,202,202,206,206,206,206,210,210,210,214,214,214,214,217,217,217,217,221,221,221,221,225,225,225,225,229,229,229,229,233,233,233,233,237,237,237,237,241,241,241,245,245,245,245,249,249,255],
		is_timebased: false,
		has_custom_pipeline: true,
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
					"EN":"Angle",
					"FR":"Angle"
				},
				slug: "angle",
				type: "slider",
				min: 0,
				max: 180,
				value: 0,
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
				value: 0,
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
				value: 0,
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
				value: 0,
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
				value: 0,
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
				value: 0,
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
				value: 0,
				step: 5,
				unit: "°",
				color_mode: "CMYK",
				uniform: "angle_k",
				process_to_uniform: function(input) {
					return input * (Math.PI / 180);
				}
			},
			{
				label: {
					"EN":"Matrix",
					"FR":"Matrice"
				},
				slug: "matrice",
				type: "radio",
				value: 3,
				should_reset_buffer: true,
				all_values: [{
						mode: 0,
						label: {
							"EN":"Checkerboard",
							"FR":"Damier"
						}
					},
					{
						mode: 1,
						label: {
							"EN":"2 x 2",
							"FR":"2 x 2"
						}
					},
					{
						mode: 2,
						label: {
							"EN":"4 x 4",
							"FR":"4 x 4"
						}
					},
					{
						mode: 3,
						label: {
							"EN":"8 x 8",
							"FR":"8 x 8"
						}
					},
					{
						mode: 4,
						label: {
							"EN":"16 x 16",
							"FR":"16 x 16"
						}
					},
					{
						mode: 5,
						label: {
							"EN":"32 x 32",
							"FR":"32 x 32"
						}
					}
				],
				uniform: "matrice",
				process_to_uniform: function(input) {
					return input;
				}
			},
			/*{
				label: {
					"EN":"Fusion",
					"FR":"Fusion"
				},
				slug: "fusion",
				type: "slider",
				min: 0,
				max: 100,
				value: 0,
				step: 1,
				uniform: "fusion",
				process_to_uniform: x => x / 100,
				gradient_view: {
					bypass: false
				}
			},*/
		],


		start(engine, callback) {


			engine.load_shaders({
				bayer: [
					"shaders/rect.vert",
					"trames/bayer/bayer.frag"
				],
				blur: [
					"shaders/rect.vert",
					"trames/bayer/blur.frag"
				]
			}, () => {
				engine.state.trame = false;
				engine.should_update = true;

				console.log("bayer shaders loaded")
				callback();
			});
		},



		update(engine, frames, callback) {		

			engine.settings.image = frames.lut.attachments[0];
			engine.draw(engine.material.bayer, engine.mesh.quad, frames.trame.framebuffer, [0, 0, engine.settings.canvas_width, engine.settings.canvas_height]);
			
			engine.settings.image = frames.trame.attachments[0];
			engine.draw(engine.material.blur, engine.mesh.quad, frames.fb_externe.framebuffer, [0, 0, engine.settings.canvas_width, engine.settings.canvas_height]);
		
			engine.result = frames.fb_externe.attachments[0];


			callback(engine.result);
			engine.should_update = false;
			engine.state.trame = true;


		}


	}
});