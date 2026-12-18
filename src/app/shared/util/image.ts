/**
 * Compresse une photo avant l'envoi (PJ-01, terrain 3G) : plus grand cote 1600 px, JPEG, et
 * qualite baissee jusqu'a passer sous 500 Ko. Les fichiers non-image sont rendus tels quels.
 */
export async function compresserPhoto(fichier: File, maxOctets = 500 * 1024, maxCote = 1600): Promise<File> {
  if (!fichier.type.startsWith('image/')) {
    return fichier;
  }
  if (fichier.size <= maxOctets && fichier.type === 'image/jpeg') {
    return fichier;
  }
  const image = await charger(fichier);
  let cote = maxCote;
  let qualite = 0.82;
  for (let essai = 0; essai < 8; essai++) {
    const echelle = Math.min(1, cote / Math.max(image.width, image.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(image.width * echelle);
    canvas.height = Math.round(image.height * echelle);
    canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>(r => canvas.toBlob(r, 'image/jpeg', qualite));
    if (blob && (blob.size <= maxOctets || essai === 7)) {
      const nom = fichier.name.replace(/\.[^.]+$/, '') + '.jpg';
      return new File([blob], nom, { type: 'image/jpeg' });
    }
    qualite = Math.max(0.5, qualite - 0.1);
    if (qualite <= 0.5) {
      cote = Math.round(cote * 0.8);
    }
  }
  return fichier;
}

function charger(fichier: File): Promise<HTMLImageElement> {
  return new Promise((ok, ko) => {
    const url = URL.createObjectURL(fichier);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); ok(img); };
    img.onerror = e => { URL.revokeObjectURL(url); ko(e); };
    img.src = url;
  });
}
