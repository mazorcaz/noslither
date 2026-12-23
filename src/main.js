/*
 * noslither main script
 * You can paste this into the console
 */

if (window.noslither) {
	throw new Error('tried to load noslither twice');
}

(function(initfn) {
	if (document.readyState == 'loading') {
		document.addEventListener('DOMContentLoaded', initfn);
	} else {
		initfn();
	}
})(function() {

	window.noslither = {};
	noslither.active = true;
	noslither.apply = function() {
		noslither.zoom.apply();
		noslither.bot.apply();
		noslither.cw.apply();
	}

	document.addEventListener('keydown', e => {
		if (playing) {
			if (e.code == 'KeyC') {
				noslither.active = !noslither.active;
				noslither.apply();
			} else if (e.code == 'KeyB') {
				noslither.bot.active = !noslither.bot.active;
				noslither.bot.apply();
			} else if (e.code == 'KeyW') {
				noslither.cw.active = !noslither.cw.active;
				noslither.cw.apply();
			}
		} 
	});

	noslither.zoom = {};
	noslither.zoom.active = true;
	noslither.zoom.factor = 1;
	noslither.zoom.apply = function() {
		noslither.zoom.applying = true;
		resize();
	}

	document.addEventListener('wheel', e => {
		noslither.zoom.factor *= e.deltaY > 0 ? 0.8 : 1.2;
		if (noslither.zoom.factor < 0.2) noslither.zoom.factor = 0.2;
		if (noslither.zoom.factor > 5) noslither.zoom.factor = 5;
		noslither.zoom.apply();
	});
	
	noslither.cw = {};
	noslither.cw.active = true;
	noslither.cw.elem = document.createElement('canvas');
	noslither.cw.elem.style.position = "absolute";
	noslither.cw.elem.style.left = "0px";
	noslither.cw.elem.style.top = "0px";
	noslither.cw.elem.style.width = "100vw";
	noslither.cw.elem.style.height = "100vh";
	noslither.cw.elem.style.pointerEvents = "none";
	noslither.cw.elem.style.zIndex = "100";
	document.body.appendChild(noslither.cw.elem);
	noslither.cw.ctx = noslither.cw.elem.getContext('2d');
	noslither.cw.fn = function() {
		noslither.cw.ctx.clearRect(0, 0, noslither.cw.elem.width, noslither.cw.elem.height);
		if (!noslither.active || !noslither.cw.active) return;
		requestAnimationFrame(noslither.cw.fn);
		if (!playing) return;
		
		let ct = Date.now();
		let secs = (ct - noslither.cw.lt) / 1000;
		noslither.cw.lt = ct;
		
		let arcs = 0;
		
		for (let i=0; i<slithers.length; i++) {
			let snake = slithers[i];
			if (!snake) continue;
			if (snake.id == slither.id) continue;
			if (snake.dead_amt >= 0) continue;
			
			let angs = [];

			for (let j=0; j<snake.pts.length; j++) {
				let pt = snake.pts[j];
				
				let dx = pt.xx - slither.xx;
				let dy = pt.yy - slither.yy;
				
				let ang = (Math.atan2(dy, dx) + 2 * Math.PI) % (2 * Math.PI);
				
				angs.push(ang);
			}
			
			if (angs.length < 10) continue;
			
			angs.sort(function(a, b) { return a - b });
			
			let prevAng = angs[angs.length - 1];
			let maxDiff = 0;
			let maxLower = 0;
			let maxHigher = 0;
			
			for (let j=0; j<angs.length; j++) {
				let ang = angs[j];
				let diff = (ang - prevAng + Math.PI * 2) % (Math.PI * 2);
				if (diff > maxDiff) {
					maxDiff = diff;
					maxLower = prevAng;
					maxHigher = ang;
				}
				prevAng = ang;
			}
			
			if (maxDiff < Math.PI) {
				let rad = Math.min(window.innerWidth, window.innerHeight) / 4;
				rad *= 1 + 0.2 * arcs;
				
				noslither.cw.ctx.beginPath();
				noslither.cw.ctx.arc(
					window.innerWidth/2,
					window.innerHeight/2,
					rad,
					maxHigher,
					maxLower
				);
				noslither.cw.ctx.strokeStyle = snake.cs;
				noslither.cw.ctx.lineWidth = 4;
				noslither.cw.ctx.stroke();
				
				noslither.cw.ctx.beginPath();
				for (let i=0; i<angs.length; i++) {
					noslither.cw.ctx.moveTo(
						window.innerWidth/2 + Math.cos(angs[i]) * rad,
						window.innerHeight/2 + Math.sin(angs[i]) * rad
					);
					noslither.cw.ctx.arc(
						window.innerWidth/2 + Math.cos(angs[i]) * rad,
						window.innerHeight/2 + Math.sin(angs[i]) * rad,
						10,
						0,
						2 * Math.PI
					);
				}
				noslither.cw.ctx.fillStyle = snake.cs;
				noslither.cw.ctx.fill();
				
				arcs++;
			}
		}

	}
	noslither.cw.apply = function() {
		noslither.cw.resize();
		noslither.cw.lt = Date.now();
		if (noslither.active && noslither.cw.active) {
			requestAnimationFrame(noslither.cw.fn);
		}
	}
	noslither.cw.resize = function() {
		noslither.cw.elem.width = window.innerWidth;
		noslither.cw.elem.height = window.innerHeight;
	}
	window.addEventListener("resize", noslither.cw.resize);
	
	noslither.bot = {};
	noslither.bot.active = false;
	noslither.bot.food = null;
	noslither.bot.fn = function() {
		if (!noslither.active || !noslither.bot.active) {
			kd_r = false;
			kd_l = false;
			noslither.bot.food = null;
			return;
		}
		requestAnimationFrame(noslither.bot.fn);
		if (!playing) return;

		let trad = slither.sp / (mamu * slither.scang * slither.spang) / 4;
		let tradSqr = trad * trad;

		let minCost = Infinity;
		let min = null;
		
		let leftc = 0;
		let rightc = 0;
		
		let threatc = 0;
		let threatx = 0;
		let threaty = 0;

		for (let i=0; i<slithers.length; i++) {
			let snake = slithers[i];
			if (!snake) continue;
			if (snake.id == slither.id) continue;

			let partRad = snake.sc * 29;
			
			let hdx = snake.xx - slither.xx;
			let hdy = snake.yy - slither.yy;
			let hdistance = Math.sqrt(hdx * hdx + hdy * hdy);
			if (hdistance <= trad * 16 + partRad) {
				threatc++;
				threatx += hdx / hdistance;
				threaty += hdy / hdistance;
			}
			
			let buckets = new Uint8Array(64);

			for (let j=0; j<snake.pts.length; j++) {

				let pt = snake.pts[j];
				let dx = pt.xx - slither.xx;
				let dy = pt.yy - slither.yy;
				
				let ang = (Math.atan2(dy, dx) + 2 * Math.PI) % (2 * Math.PI);
				let bid = Math.floor(ang * 64 / (2 * Math.PI)) & 63;
				buckets[bid] = 1;

				let distance = Math.sqrt(dx ** 2 + dy ** 2);
				
				let cos = Math.cos(slither.ang);
				let sin = Math.sin(slither.ang);
				let distanceLeftSqr = (slither.xx + sin * trad - pt.xx) ** 2 + (slither.yy - cos * trad - pt.yy) ** 2;
				let distanceRightSqr = (slither.xx - sin * trad - pt.xx) ** 2 + (slither.yy + cos * trad - pt.yy) ** 2;
				
				let reach = trad + partRad + slither.sc * 29;
				let reachSqr = reach * reach;

				if (distanceLeftSqr <= reachSqr) {
					leftc++;
				}
				if (distanceRightSqr <= reachSqr) {
					rightc++;
				}
			}
			
			let curBlocked = 0;
			let maxBlocked = 0;
			let bestEndIndex = 0;
			for (let k=0; k<128; k++) {
				let i = k & 63;
				if (buckets[i] === 1) {
					curBlocked++;
					if (curBlocked > maxBlocked) {
						maxBlocked = curBlocked;
						bestEndIndex = i;
					}
				} else {
					curBlocked = 0;
				}
			}
			maxBlocked = Math.min(maxBlocked, 64);
			
			if (maxBlocked >= 32) {
				console.log("encircled");
				let ang = (bestEndIndex - maxBlocked/2 + 64) % 64;
				ang = ang / 32 * Math.PI;
				threatx += Math.cos(ang);
				threaty += Math.sin(ang);
				threatc++;
			}
		}

		if (leftc && rightc) {
			console.log('escaping');
			if (rightc <= leftc) {
				kd_l = false;
				kd_r = true;
			} else {
				kd_r = false;
				kd_l = true;
			}
			return;
		} else {
			kd_l = false;
			kd_r = false;
		}
		
		if (threatc > 0) {
			let angle = Math.atan2(-threaty, -threatx);
			let diff = (angle - slither.ang);
			diff = Math.atan2(Math.sin(diff), Math.cos(diff));
			if (Math.abs(diff) < 0.1) {
				kd_l = false;
				kd_r = false;
			} else if (diff > 0) {
				kd_l = false;
				kd_r = true;
			} else if (diff < 0) {
				kd_r = false;
				kd_l = true;
			}
			return;
		}

		for (let i=0; i<foods.length; i++) {
			let food = foods[i];
			if (!food) continue;
			if (food.eaten_fr) continue;

			let distanceSqr = (slither.xx - food.xx) ** 2 + (slither.yy - food.yy) ** 2;
			let distance = Math.sqrt(distanceSqr);
			
			let cos = Math.cos(slither.ang);
			let sin = Math.sin(slither.ang);
			let distanceLeftSqr = (slither.xx + sin * trad - food.xx) ** 2 + (slither.yy - cos * trad - food.yy) ** 2;
			let distanceRightSqr = (slither.xx - sin * trad - food.xx) ** 2 + (slither.yy + cos * trad - food.yy) ** 2;

			if (distanceLeftSqr <= tradSqr) continue;
			if (distanceRightSqr <= tradSqr) continue;

			let angle = Math.atan2(food.yy - slither.yy, food.xx - slither.xx);
			let diff = (angle - slither.ang);
			diff = Math.atan2(Math.sin(diff), Math.cos(diff));

			let cost = distance + Math.abs(diff * 10) - (food.sz) * 200;
			if (cost < minCost) {
				minCost = cost;
				min = food;
			}
		}

		if (min) {
			let angle = Math.atan2(min.yy - slither.yy, min.xx - slither.xx);
			let diff = (angle - slither.ang);
			diff = Math.atan2(Math.sin(diff), Math.cos(diff));
			if (Math.abs(diff) < 0.1) {
				kd_l = false;
				kd_r = false;
			} else if (diff > 0) {
				kd_l = false;
				kd_r = true;
			} else if (diff < 0) {
				kd_r = false;
				kd_l = true;
			}
		}
	}
	noslither.bot.apply = function() {
		if (noslither.active && noslither.bot.active) {
			requestAnimationFrame(noslither.bot.fn);
		}
	}

	window.resize = function() {
		ww = Math.ceil(window.innerWidth);
		hh = Math.ceil(window.innerHeight);

		if (ww != lww || hh != lhh || noslither.zoom.applying) {
			lww = ww;
			lhh = hh;
			noslither.zoom.applying = false;
			svl_bg.style.width = ww + "px";
			svl_bg.style.height = hh + "px";
			svl.style.left = Math.round(ww / 2 - svlww / 2) + "px";
			svl.style.top = Math.round(hh / 2 - svlhh / 2) + "px";
			sbmc.style.width = ww + "px";
			sbmc.style.height = hh + "px";
			hsu = 0;
			if (mbi) {
				var sc = ww / 1245;
				mbi.width = 1245 * sc;
				hsu = Math.ceil(260 * sc);
				mbi.height = hsu;
				hh -= hsu
			}
			ww -= wsu;
			try {
				ocho.style.width = ww + "px";
				ocho.style.height = hh + "px";
				adsController.resize(ww, hh)
			} catch (e) {}
			reposEnterCode();
			if (buildia_shown) reposBuildia();
			if (partycity_shown) reposPartyCity();
			loch.style.bottom = 16 + hsu + "px";
			reposLbf();
			lbh.style.right = 4 + wsu + "px";
			lbs.style.right = 4 + wsu + "px";
			lbn.style.right = 64 + wsu + "px";
			lbp.style.right = lb_w + 64 + 16 + wsu + "px";
			loch.style.right = 16 + wsu + "px";
			plq.style.right = 10 + wsu + "px";
			clq.style.left = Math.floor(ww / 2 - 130) + "px";
			login.style.width = ww + "px";
			grqh.style.right = 20 + wsu + "px";
			etcoh.style.right = 20 + wsu + "px";
			csrvh.style.right = 20 + wsu + "px";
			if (teams_exist) {
				trumpbtnh.style.left = Math.round(ww / 2 + 290 / 2) + "px";
				trumpbtnh.style.top = Math.round(hh - 218) + "px";
				votetxth.style.left = Math.round(ww / 2 - 290 / 2) + "px";
				votetxth.style.top = Math.round(hh - 144) + "px";
				kamalabtnh.style.left = Math.round(ww / 2 - 290 / 2 - 202) + "px";
				kamalabtnh.style.top = Math.round(hh - 218) + "px"
			}
			reposGraphicsQuality();
			pskh.style.left = Math.round(ww * .25 - 44) + "px";
			nskh.style.left = Math.round(ww * .75 - 44) + "px";
			reposSkinStuff();
			pskh.style.top = Math.round(hh / 2 - 44) + "px";
			nskh.style.top = Math.round(hh / 2 - 44) + "px";
			ldmc.style.left = ww / 2 - 64 + "px";
			ldmc.style.top = hh / 2 - 64 + "px";
			reposBskbtns();
			reposCosbtns();
			var wdl = 1800;
			var dl = Math.sqrt(ww * ww + hh * hh);
			var nmww = Math.ceil(ww * wdl / dl);
			var nmhh = Math.ceil(hh * wdl / dl);
			if (nmww > 1500) {
				nmhh = Math.ceil(nmhh * 1500 / nmww);
				nmww = 1500
			}
			if (nmhh > 1500) {
				nmww = Math.ceil(nmww * 1500 / nmhh);
				nmhh = 1500
			}
			if (noslither.active && noslither.zoom.active) {
				nmww /= noslither.zoom.factor;
				nmhh /= noslither.zoom.factor;
			}
			if (hh < 560) lgbsc = Math.max(50, hh) / 560;
			else lgbsc = 1;
			var sc = Math.round(lgbsc * lgcsc * 1E5) / 1E5;
			if (sc == 1) {
				trf(login, "");
				login.style.top = "0px"
			} else {
				var lgt = Math.round(hh * (1 - lgbsc) * 1E5) / 1E5;
				login.style.top = -lgt + "px";
				trf(login, "scale(" + sc + "," + sc + ")")
			}
			if (mww != nmww || mhh != nmhh) {
				mww = nmww;
				mhh = nmhh;
				mc.width = mww;
				mc.height = mhh;
				mwwp50 = mww + 50;
				mhhp50 = mhh + 50;
				mwwp150 = mww + 150;
				mhhp150 = mhh + 150;
				mww2 = mww / 2;
				mhh2 = mhh / 2;
				rdgbg()
			}
			csc = Math.min(ww / mww, hh / mhh);
			trf(mc, "scale(" + csc + "," + csc + ")");
			mc.style.left = Math.floor(ww / 2 - mww / 2) + "px";
			mc.style.top = Math.floor(hh / 2 - mhh / 2) + "px"
		}
		redraw()
	}

});

noslither.apply();
console.log('noslither loaded successfully');
