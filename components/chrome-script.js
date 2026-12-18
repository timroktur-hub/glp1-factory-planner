function showSlide(num, el) {
  document.querySelectorAll('.slide').forEach(s => s.classList.remove('active'));
  document.getElementById('slide-' + num).classList.add('active');
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  el.classList.add('active');
  window.scrollTo({ top: document.querySelector('.tabs').offsetTop, behavior: 'smooth' });
}
