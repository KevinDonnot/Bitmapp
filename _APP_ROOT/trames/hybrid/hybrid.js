(function() {
	return {
		slug: "hybrid",
		name: {
			"EN":"Hybrid",
			"FR":"Hybride"
		},
		description:  {
			"EN":"",
			"FR":""
		},
		url_info: "",
		category: 0,
		shader: "trames/hybrid/hybrid.frag",
		is_timebased: false,
		has_custom_pipeline: true,
		linearisation:[0,8,11,13,15,16,18,19,20,21,22,23,24,26,26,27,28,29,30,31,32,32,33,34,35,36,36,37,37,38,38,39,40,41,41,42,43,43,44,44,45,46,46,47,47,48,49,49,50,50,51,51,52,52,52,53,53,53,54,54,55,55,56,56,58,58,59,59,60,60,61,64,65,62,68,69,70,71,74,75,76,77,78,79,82,83,84,85,86,88,89,90,91,92,94,95,96,97,99,100,101,103,104,105,106,108,109,109,110,112,113,114,116,116,117,118,118,120,120,121,121,123,124,124,125,125,127,127,128,128,129,129,130,130,132,133,133,134,136,136,137,138,140,140,141,142,144,145,145,146,148,149,150,152,153,154,155,157,158,159,160,162,163,164,165,167,168,169,170,171,173,174,176,177,178,180,181,182,184,185,186,187,194,191,192,195,196,196,197,197,198,198,199,199,200,200,201,201,202,202,203,203,204,204,205,205,206,207,207,208,208,209,209,210,211,211,212,212,213,213,213,214,215,215,216,217,218,218,219,220,220,221,221,222,223,224,225,226,227,227,228,229,230,231,232,233,234,235,237,238,239,241,243,245,247,255],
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
			},
			{	
				label: {
					"EN":"Blue noise mode",
					"FR":"Mode bruit bleu"
				},
				slug: "use_dot_shift",
				type: "checkbox",
				value: true,
				uniform: "use_dot_shift",
				process_to_uniform: function(input) {
					return input ? 1 : 0;
				}
			},
			{	
				label: {
					"EN":"Bayer mode",
					"FR":"Mode Bayer"
				},
				slug: "use_bayer",
				type: "checkbox",
				value: true,
				uniform: "use_bayer",
				process_to_uniform: function(input) {
					return input ? 1 : 0;
				}
			}
		],

		start(engine, callback) {

			engine.load_shaders({
				hybrid: [
					"shaders/rect.vert",
					"trames/hybrid/hybrid.frag"
				]
			}, () => {
				engine.state.trame = false;
				engine.should_update = true;

				console.log("hybrid shader loaded")
				callback();
			});
		},

		update(engine, frames, callback) {
			// --- raccord euclidien / points flous : mêmes surfaces à la frontière ---
			const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

			// couverture d'encre de la trame euclidienne au niveau v : part de la cellule où
			// 0.5 + 0.275 (cos a + cos b) > v, pour des phases a, b uniformes
			function euclidCoverage(v) {
			  const t = (v - 0.5) / 0.275, N = 4096;
			  let acc = 0;
			  for (let i = 0; i < N; i++) {
			    const a = 2 * Math.PI * (i + 0.5) / N;
			    acc += Math.acos(clamp(t - Math.cos(a), -1, 1)) / Math.PI;   // P(cos b > c) = acos(c) / π
			  }
			  return acc / N;
			}

			// couverture d'encre du point flou seuillé (disque de rayon 0.7071 R dans la cellule unité)
			function roundCoverage(v) {
			  const B = 0.5;
			  const ts = 0.5 - Math.sin(Math.asin(clamp(1 - 2 * v, -1, 1)) / 3);
			  const R = clamp(1 - v * (1 + 2 * B) + 2 * B * ts, 0, 1);
			  const r = Math.min(0.70710678 * R, 0.70710678);
			  if (r <= 0.5) return Math.PI * r * r;
			  return 4 * (0.5 * Math.sqrt(r * r - 0.25) + r * r * (Math.PI / 4 - Math.acos(0.5 / r)));
			}

			// niveau où le point flou couvre la surface demandée (la couverture décroît avec le niveau)
			function levelForCoverage(target) {
			  let lo = 0, hi = 1;
			  for (let i = 0; i < 50; i++) {
			    const mid = (lo + hi) / 2;
			    if (roundCoverage(mid) > target) lo = mid; else hi = mid;
			  }
			  return hi;
			}


			// PRECOMPUTE DOT SURFACE TO AVOID HEAVY SHADER
			const REMAP_SCALE = 0.82;
			const REMAP_OFFSET = 0.09;      // identique au shader (remap symétrique)
			const HYBRID_START = 0.67;

			const hybrid_start_remaped = HYBRID_START * REMAP_SCALE + REMAP_OFFSET;
			engine.settings.hybrid_start_level = euclidCoverage(hybrid_start_remaped);

			////////
			engine.settings.image = frames.lut.attachments[0];
			engine.draw(engine.material.hybrid, engine.mesh.quad, frames.trame.framebuffer, [0, 0, engine.settings.canvas_width, engine.settings.canvas_height]);		
			engine.result = frames.trame.attachments[0];

			callback(engine.result);
			engine.should_update = false;
			engine.state.trame = true;
			


		}


	


	}
});