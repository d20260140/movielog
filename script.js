/* ==========================================================
   MOVIELOG — TMDB API project starter
   1) Get your TMDB API Key (v3) and paste it below.
   2) Save all three files in the same folder.
   ========================================================== */
const API_KEY = "YOUR_TMDB_API_KEY_HERE"; // <-- Replace with your API key later
const API_BASE = "https://api.themoviedb.org/3";
const IMG_BASE = "https://image.tmdb.org/t/p/";
const PLACEHOLDER_POSTER = "https://placehold.co/500x750/24212a/d7ad55?text=No+Poster";

const GENRES = [
  {id:0, name:"전체", emoji:"✦"}, {id:28,name:"액션",emoji:"⚡"}, {id:12,name:"모험",emoji:"🧭"},
  {id:16,name:"애니메이션",emoji:"✿"}, {id:35,name:"코미디",emoji:"☻"}, {id:18,name:"드라마",emoji:"✧"},
  {id:10749,name:"로맨스",emoji:"♡"}, {id:878,name:"SF",emoji:"✦"}, {id:53,name:"스릴러",emoji:"◈"},
  {id:27,name:"공포",emoji:"☾"}, {id:14,name:"판타지",emoji:"✧"}, {id:99,name:"다큐멘터리",emoji:"▣"}
];
const state = {
  page: "home", genre: 0, search: "", sort: "popular", pageNum: 1,
  movies: [], popular: [], genres: [], wishlist: loadStore("movielog_wishlist", []),
  watched: loadStore("movielog_watched", {}), detailMovie: null
};
function loadStore(key, fallback){ try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } }
function saveStore(){ localStorage.setItem("movielog_wishlist", JSON.stringify(state.wishlist)); localStorage.setItem("movielog_watched", JSON.stringify(state.watched)); }
function poster(path, size="w500"){ return path ? `${IMG_BASE}${size}${path}` : PLACEHOLDER_POSTER; }
function escapeHTML(value=""){ return String(value).replace(/[&<>'"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;",'"':"&quot;"}[c])); }
function movieGenreNames(movie){ const ids=movie.genre_ids||movie.genres?.map(g=>g.id)||[]; return ids.map(id=>GENRES.find(g=>g.id===id)?.name).filter(Boolean).join(" · "); }
function toast(message){ const el=document.getElementById("toast"); el.textContent=message; el.classList.add("show"); clearTimeout(toast.timer); toast.timer=setTimeout(()=>el.classList.remove("show"),2300); }
function isSaved(id){ return state.wishlist.some(m=>m.id===id); }
function isWatched(id){ return !!state.watched[id]; }
function apiReady(){ if(!API_KEY || API_KEY.includes("YOUR_TMDB")){ showApiNotice(); return false; } return true; }
function showApiNotice(){ const msg="TMDB API 키를 script.js 상단 API_KEY에 입력하면 영화 데이터가 표시됩니다.";
  ["homePopular","movieGrid"].forEach(id=>{const el=document.getElementById(id); if(el) el.innerHTML=`<div class="error-message">${msg}</div>`;}); }
async function api(path, params={}){
  if(!apiReady()) throw new Error("API 키를 먼저 입력해주세요.");
  const url=new URL(`${API_BASE}${path}`); url.searchParams.set("api_key",API_KEY); url.searchParams.set("language","ko-KR"); Object.entries(params).forEach(([k,v])=>url.searchParams.set(k,v));
  const response=await fetch(url); if(!response.ok) throw new Error(`TMDB API 오류 (${response.status})`); return response.json();
}
async function fetchPopular(page=1){return api("/movie/popular",{page});}
async function fetchTopRated(page=1){return api("/movie/top_rated",{page});}
async function fetchSearch(query,page=1){return api("/search/movie",{query,page,include_adult:false});}
async function fetchGenreMovies(genreId,page=1){return api("/discover/movie",{with_genres:genreId,page,sort_by:"popularity.desc"});}
async function fetchMovieDetail(id){return api(`/movie/${id}`,{append_to_response:"credits"});}

function movieCard(movie){ const saved=isSaved(movie.id), watched=isWatched(movie.id); return `
  <article class="movie-card" data-movie-id="${movie.id}">
    <div class="poster-wrap" data-open-movie="${movie.id}">
      <img loading="lazy" src="${poster(movie.poster_path)}" alt="${escapeHTML(movie.title)} 포스터" onerror="this.src='${PLACEHOLDER_POSTER}'">
      <div class="poster-overlay"></div>
      <div class="poster-actions"><button class="icon-button ${saved?'saved':''}" data-wish="${movie.id}" title="찜">${saved?'♥':'♡'}</button>${watched?'<span class="icon-button" title="관람 완료">✓</span>':''}</div>
      <div class="poster-bottom"><span>상세 보기</span><span>↗</span></div>
    </div>
    <div class="movie-card-info"><h3 title="${escapeHTML(movie.title)}">${escapeHTML(movie.title)}</h3><div class="movie-sub"><span>${(movie.release_date||"").slice(0,4)||"개봉연도 미상"}</span><span class="rating">★ ${Number(movie.vote_average||0).toFixed(1)}</span></div></div>
  </article>`; }
function renderGrid(containerId,movies){const el=document.getElementById(containerId); if(!el)return; el.innerHTML=movies?.length?movies.map(movieCard).join(""):`<div class="error-message">표시할 영화가 없습니다.</div>`;}
function renderGenreChips(){const el=document.getElementById("genreChips"); el.innerHTML=GENRES.map(g=>`<button class="chip ${state.genre===g.id?'active':''}" data-genre="${g.id}">${g.name}</button>`).join("");}
function renderHomeGenres(){const el=document.getElementById("homeGenres"); el.innerHTML=GENRES.filter(g=>g.id!==0).slice(0,6).map(g=>`<button class="genre-tile" data-genre-home="${g.id}"><span>${g.emoji}</span><strong>${g.name}</strong></button>`).join("");}
let heroMovies=[], heroIndex=0, heroTimer, heroPaused=false, heroRequest=0;
function showHero(index){
  if(!heroMovies.length)return;
  heroIndex=(index+heroMovies.length)%heroMovies.length;
  const movie=heroMovies[heroIndex], request=++heroRequest;
  const url=poster(movie.backdrop_path,"w1280"), img=new Image();
  img.onload=()=>{if(request!==heroRequest)return; const bg=document.getElementById("heroBg"); bg.style.backgroundImage=`url('${url}')`; bg.classList.remove("hero-fade"); void bg.offsetWidth; bg.classList.add("hero-fade"); document.getElementById("heroMeta").textContent=`추천 영화 · ${movie.title} · ★ ${Number(movie.vote_average||0).toFixed(1)}`;};
  img.src=url;
}
function resetHeroTimer(){clearInterval(heroTimer); if(!heroPaused&&heroMovies.length>1)heroTimer=setInterval(()=>{if(state.page==="home"&&!document.hidden&&!state.detailMovie)showHero(heroIndex+1);},5000);}
function startHero(movies){heroMovies=movies.filter(m=>m.backdrop_path).slice(0,5);if(!heroMovies.length)return;showHero(0);document.getElementById("heroControls").classList.toggle("hidden",heroMovies.length<2);document.getElementById("heroPrev").onclick=()=>{showHero(heroIndex-1);resetHeroTimer();};document.getElementById("heroNext").onclick=()=>{showHero(heroIndex+1);resetHeroTimer();};document.getElementById("heroPause").onclick=()=>{heroPaused=!heroPaused;const btn=document.getElementById("heroPause");btn.textContent=heroPaused?"▶":"Ⅱ";btn.setAttribute("aria-label",heroPaused?"자동 전환 재생":"자동 전환 일시정지");resetHeroTimer();};resetHeroTimer();}

async function loadHome(){renderHomeGenres(); try{const data=await fetchPopular(1); state.popular=data.results||[]; renderGrid("homePopular",state.popular.slice(0,10)); startHero(state.popular);}catch(e){document.getElementById("homePopular").innerHTML=`<div class="error-message">${escapeHTML(e.message)}</div>`;}}
async function loadMovies(reset=true){if(reset){state.pageNum=1;state.movies=[];} const grid=document.getElementById("movieGrid");grid.innerHTML='<div class="loading">영화를 불러오는 중…</div>'; try{let data;if(state.search.trim()) data=await fetchSearch(state.search.trim(),state.pageNum); else if(state.genre) data=await fetchGenreMovies(state.genre,state.pageNum); else if(state.sort==="rating") data=await fetchTopRated(state.pageNum); else if(state.sort==="newest") data=await api("/discover/movie",{page:state.pageNum,sort_by:"release_date.desc","release_date.lte":new Date().toISOString().slice(0,10)}); else data=await fetchPopular(state.pageNum); const results=data.results||[]; state.movies=reset?results:[...state.movies,...results]; renderGrid("movieGrid",state.movies); document.getElementById("movieResultsCaption").textContent=state.search?`“${state.search}” 검색 결과`:(state.genre?`${GENRES.find(g=>g.id===state.genre)?.name||"장르"} 영화`:state.sort==="rating"?"평점 높은 영화":state.sort==="newest"?"최신 영화":"인기 영화"); document.getElementById("loadMore").style.display=results.length?"block":"none";}catch(e){grid.innerHTML=`<div class="error-message">${escapeHTML(e.message)}</div>`;}}
function renderWishlist(){renderGrid("wishlistGrid",state.wishlist);document.getElementById("wishlistGrid").classList.toggle("hidden",!state.wishlist.length);document.getElementById("wishlistEmpty").classList.toggle("hidden",!!state.wishlist.length);document.getElementById("wishlistCaption").textContent=`저장한 영화 ${state.wishlist.length}편`;document.getElementById("wishNavCount").textContent=state.wishlist.length;}
function renderDiary(){const movies=Object.values(state.watched);renderGrid("diaryGrid",movies);document.getElementById("diaryGrid").classList.toggle("hidden",!movies.length);document.getElementById("diaryEmpty").classList.toggle("hidden",!!movies.length);document.getElementById("watchedCount").textContent=movies.length;document.getElementById("savedCount").textContent=state.wishlist.length;const avg=movies.length?movies.reduce((sum,m)=>sum+(Number(m.userRating)||0),0)/movies.length:0;document.getElementById("averageRating").textContent=movies.length?avg.toFixed(1):"—";document.getElementById("diaryCaption").textContent=`총 ${movies.length}편`;}
function refreshSaved(){renderWishlist();renderDiary();}
function toggleWish(movie){if(isSaved(movie.id)){state.wishlist=state.wishlist.filter(m=>m.id!==movie.id);toast("찜 목록에서 삭제했어요.");}else{state.wishlist.unshift(movie);toast("찜 목록에 저장했어요.");}saveStore();refreshSaved();}
function toggleWatched(movie){if(isWatched(movie.id)){delete state.watched[movie.id];toast("관람 기록을 삭제했어요.");}else{state.watched[movie.id]={...movie,userRating:0,review:"",watchedAt:new Date().toISOString()};toast("관람한 영화로 기록했어요.");}saveStore();refreshSaved();}
function openModal(movie){state.detailMovie=movie;const watched=state.watched[movie.id];const saved=isSaved(movie.id);const rating=watched?.userRating||0;const review=watched?.review||"";document.getElementById("modalBody").innerHTML=`<img class="modal-poster" src="${poster(movie.poster_path)}" alt="${escapeHTML(movie.title)} 포스터" onerror="this.src='${PLACEHOLDER_POSTER}'"><div class="modal-info"><p class="eyebrow">MOVIE 상세 보기</p><h2>${escapeHTML(movie.title)}</h2><div class="modal-meta">${(movie.release_date||"").slice(0,4)||"—"} · ${movieGenreNames(movie)||"장르 미상"} · <span class="rating">★ ${Number(movie.vote_average||0).toFixed(1)}</span></div><p class="modal-overview">${escapeHTML(movie.overview||"등록된 줄거리가 없습니다.")}</p><div class="modal-actions"><button class="button button-outline" id="modalWish">${saved?"♥ 저장됨":"♡ 보고 싶은 영화에 추가"}</button><button class="button button-primary" id="modalWatched">${watched?"✓ 감상 완료":"감상한 영화로 등록"}</button></div><div class="review-box"><h3>나의 별점 및 감상평</h3><p class="modal-meta">별점과 감상평은 관람 기록에 저장됩니다.</p><div class="stars" id="ratingStars">${[1,2,3,4,5].map(n=>`<button class="star ${rating>=n?'active':''}" data-rating="${n}" aria-label="${n}점">★</button>`).join("")}</div><textarea id="reviewText" placeholder="영화에 대한 감상평을 남겨보세요…">${escapeHTML(review)}</textarea><button class="button button-primary" id="saveReview">감상평 저장</button></div></div>`;
 document.getElementById("movieModal").classList.remove("hidden");document.body.style.overflow="hidden";
 document.getElementById("modalWish").onclick=()=>{toggleWish(movie);openModal(movie);};document.getElementById("modalWatched").onclick=()=>{toggleWatched(movie);openModal(movie);};document.querySelectorAll("[data-rating]").forEach(btn=>btn.onclick=()=>{document.querySelectorAll("[data-rating]").forEach(s=>s.classList.toggle("active",Number(s.dataset.rating)<=Number(btn.dataset.rating)));document.getElementById("ratingStars").dataset.value=btn.dataset.rating;});
 document.getElementById("saveReview").onclick=()=>{const existing=state.watched[movie.id]||{...movie,userRating:0,review:"",watchedAt:new Date().toISOString()};existing.userRating=Number(document.getElementById("ratingStars").dataset.value||existing.userRating||0);existing.review=document.getElementById("reviewText").value.trim();state.watched[movie.id]=existing;saveStore();refreshSaved();toast("별점과 감상평을 저장했어요.");closeModal();};
}
function closeModal(){document.getElementById("movieModal").classList.add("hidden");document.body.style.overflow="";state.detailMovie=null;}
function goPage(page){state.page=page;document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id===`page-${page}`));document.querySelectorAll(".nav-link").forEach(b=>b.classList.toggle("active",b.dataset.page===page));document.querySelector(".topbar").classList.remove("mobile-open");window.scrollTo({top:0,behavior:"smooth"});if(page==="movies")loadMovies(true);if(page==="wishlist")renderWishlist();if(page==="my-movies")renderDiary();}
let searchTimer;
function bindEvents(){document.querySelectorAll("[data-page]").forEach(el=>el.addEventListener("click",e=>{e.preventDefault();goPage(el.dataset.page);}));document.getElementById("heroExplore").onclick=()=>goPage("movies");document.getElementById("heroMyMovies").onclick=()=>goPage("my-movies");document.getElementById("mobileMenu").onclick=()=>document.querySelector(".topbar").classList.toggle("mobile-open");document.getElementById("searchInput").addEventListener("input",e=>{state.search=e.target.value;clearTimeout(searchTimer);searchTimer=setTimeout(()=>loadMovies(true),400);});document.getElementById("clearSearch").onclick=()=>{document.getElementById("searchInput").value="";state.search="";loadMovies(true);};document.getElementById("sortSelect").onchange=e=>{state.sort=e.target.value;loadMovies(true);};document.getElementById("genreChips").addEventListener("click",e=>{const btn=e.target.closest("[data-genre]");if(!btn)return;state.genre=Number(btn.dataset.genre);state.search="";document.getElementById("searchInput").value="";renderGenreChips();loadMovies(true);});document.getElementById("homeGenres").addEventListener("click",e=>{const btn=e.target.closest("[data-genre-home]");if(!btn)return;state.genre=Number(btn.dataset.genre-home);goPage("movies");});document.getElementById("loadMore").onclick=()=>{state.pageNum++;loadMovies(false);};document.addEventListener("click",async e=>{const wish=e.target.closest("[data-wish]");if(wish){e.stopPropagation();const id=Number(wish.dataset.wish);const movie=[...state.movies,...state.popular,state.wishlist,Object.values(state.watched)].flat().find(m=>m?.id===id);if(movie)toggleWish(movie);if(state.page==="movies")renderGrid("movieGrid",state.movies);return;}const open=e.target.closest("[data-open-movie]");if(open){const id=Number(open.dataset.openMovie);let movie=[...state.movies,...state.popular,state.wishlist,Object.values(state.watched)].flat().find(m=>m?.id===id);if(!movie)return;try{const detail=await fetchMovieDetail(id);movie={...movie,...detail,genre_ids:detail.genres?.map(g=>g.id)||movie.genre_ids,genres:detail.genres};}catch{}openModal(movie);}});document.getElementById("modalClose").onclick=closeModal;document.getElementById("movieModal").onclick=e=>{if(e.target.id==="movieModal")closeModal();};document.addEventListener("keydown",e=>{if(e.key==="Escape")closeModal();});}
function init(){renderGenreChips();bindEvents();refreshSaved();if(apiReady()){loadHome();loadMovies(true);}else{showApiNotice();renderHomeGenres();}}
init();
