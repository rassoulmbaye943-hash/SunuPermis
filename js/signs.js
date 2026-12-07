/* SunuPermis — affichage des panneaux de signalisation */
function spSignSVG(p, size) {
  size = size || 64;
  var src = p.image || "assets/panneaux/pdf-001.png";
  if (p.images && p.images.length) src = p.images[0];
  var label =
    (p.nom || "Panneau") +
    (p.code ? " — code " + p.code : "") +
    "";
  var cropStyle = "";
  if (p.crop) {
    var crop = p.crop;
    var xPos = (crop.x / (1004 - crop.w)) * 100;
    var yPos = (crop.y / (594 - crop.h)) * 100;
    cropStyle = ' style="width:' + ((crop.w / crop.h) * size) + 'px;height:' + size +
      'px;max-width:none;object-fit:cover;object-position:' + xPos + '% ' + yPos + '%;border-radius:0;background:#fff;"';
  }
  return (
    '<img class="sign-image" src="' +
    src +
    '"' + cropStyle +
    ' width="' +
    size +
    '" height="' +
    size +
    '" alt="' +
    label.replace(/&/g, "&amp;").replace(/"/g, "&quot;") +
    '" loading="lazy" decoding="async" onerror="this.classList.add(\'sign-image-missing\');this.alt=\'Panneau indisponible\';">'
  );
}
function spSignGallery(p, size) {
  size = size || 72;
  if (!p.images || !p.images.length) return spSignSVG(p, size);
  return '<div class="sign-image-gallery" aria-label="Dix balises illustrées">' + p.images.map(function (src, index) {
    return '<figure><img class="sign-original-pdf" src="' + src + '" width="' + size + '" height="' + size + '" alt="Balise ' + (index + 1) + '" loading="lazy" decoding="async" onerror="this.classList.add(\'sign-image-missing\');this.alt=\'Image de balise indisponible\';"><figcaption>' + (index + 1) + '</figcaption></figure>';
  }).join('') + '</div>';
}
function oct(s) {
  var k = s * 0.29,
    m = s - k;
  return (
    [k, 4].join(",") +
    " " +
    [m, 4].join(",") +
    " " +
    [s - 4, k].join(",") +
    " " +
    [s - 4, m].join(",") +
    " " +
    [m, s - 4].join(",") +
    " " +
    [k, s - 4].join(",") +
    " " +
    [4, m].join(",") +
    " " +
    [4, k].join(",")
  );
}
