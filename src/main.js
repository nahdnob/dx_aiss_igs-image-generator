// =====================================================================
// MAIN: titik awal aplikasi (seperti bootstrap/app.php di Laravel).
// Hanya menyambungkan langkah 1 → 2 → 3. Isi tiap langkah ada di steps/.
// =====================================================================
import '@/styles/app.css';
import { initPWA } from '@/pwa/register.js';
import { initWizard } from '@/steps/wizard.js';
import { initPhotoStep, showPhotoStep } from '@/steps/step1-photo.js';
import { initCropStep, openCrop, showCropStep } from '@/steps/step2-crop.js';
import { initResultStep, openResult } from '@/steps/step3-result.js';

initWizard({ toPhoto: showPhotoStep, toCrop: showCropStep });
initPhotoStep(openCrop); // langkah 1: foto siap  → buka langkah 2
initCropStep(openResult); // langkah 2: foto lurus → buka langkah 3
initResultStep();
initPWA();
