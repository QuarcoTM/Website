# Before/after comparison
Do not render fake before/after content. Capture two actual screenshots at the same viewport and page position, with approval for their use. Save both locally; use a truthful alt description and visible labels. Include assets/compare.css and assets/compare.js on the specific project page. Markup:
<section data-compare>
 <h2>Преди и след редизайна</h2>
 <div class="compare-stage"><img data-after src="AFTER" alt="Нова версия"><img data-before src="BEFORE" alt="Предишна версия"></div>
 <label for="comparison">Позиция на разделителя</label>
 <input id="comparison" class="compare-range" type="range" min="0" max="100" value="50">
 <div class="compare-labels"><span>Преди</span><span>След</span></div>
</section>
No images currently supplied, so component is not shown on public pages.
