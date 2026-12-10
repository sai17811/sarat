// Scroll → "reel" index, kept OUTSIDE React state.
// The camera reads scrollState.reel every frame; nothing re-renders on scroll.

export const scrollState = { reel: 0, chapter: 0, progress: 0, journey: 0, opening: true };

let centers: number[] = [];
let starts: number[] = [];
let scrollLength = 1;
let chapterLead = 0;
let marks: number[] = [];
let introEnd = 340;

export function measureReels() {
  const els = Array.from(document.querySelectorAll<HTMLElement>('[data-reel]'));
  starts = els.map(el => el.getBoundingClientRect().top + window.scrollY);
  centers = els.map((el,i) => starts[i] + el.offsetHeight / 2 - window.innerHeight / 2);
  scrollLength = Math.max(1,document.documentElement.scrollHeight - window.innerHeight);
  chapterLead = Math.round(window.innerHeight * .28);
  const track=document.querySelector<HTMLElement>('.hall-scroll-track');
  const opening=document.querySelector<HTMLElement>('.opening-frame');
  introEnd=Math.max(260,(track?.offsetHeight??0)-(opening?.offsetHeight??0));
  const booking=document.getElementById('booking-preview');
  const b=booking ? booking.getBoundingClientRect().top+window.scrollY + booking.offsetHeight*.30-window.innerHeight*.28 : introEnd+window.innerHeight*.7;
  marks=[0,introEnd*.44,introEnd,Math.max(introEnd+160,b),
    ...starts.slice(1).map((start,i)=>Math.min(scrollLength,start+Math.min(65,els[i+1].offsetHeight*.12)))];
  for(let i=1;i<marks.length;i++) marks[i]=Math.max(marks[i],marks[i-1]+1);
}

export function updateScroll(y: number) {
  scrollState.progress = Math.min(1, Math.max(0, y / scrollLength));
  scrollState.opening=y<=introEnd*.96;
  let shot=0;
  while(shot+1<marks.length && y>=marks[shot+1])shot++;
  scrollState.journey=shot+(shot+1<marks.length?Math.max(0,Math.min(1,(y-marks[shot])/(marks[shot+1]-marks[shot]))):0);
  scrollState.chapter = 0;
  for(let i=1;i<starts.length && starts[i]<=y+chapterLead;i++)scrollState.chapter=i;
  if(scrollState.progress >= .995 && starts.length)scrollState.chapter = starts.length-1;

  if (!centers.length || y <= centers[0]) {
    scrollState.reel = 0;
    return;
  }
  for (let k = 0; k < centers.length - 1; k++) {
    if (y < centers[k + 1]) {
      scrollState.reel = k + (y - centers[k]) / (centers[k + 1] - centers[k]);
      return;
    }
  }
  scrollState.reel = centers.length - 1;
}
