// Main JavaScript file for DOCU-EXAM PRO

document.addEventListener('DOMContentLoaded', () => {
    
    // Elements - File & Camera Input
    const btnUpload = document.getElementById('btn-upload');
    const btnUploadRef = document.getElementById('btn-upload-ref');
    const btnCamera = document.getElementById('btn-camera');
    const fileInput = document.getElementById('file-input');
    const fileRefInput = document.getElementById('file-ref-input');
    
    // Elements - Workspace
    const workspace = document.getElementById('workspace');
    const placeholderText = document.getElementById('placeholder-text');
    
    // Elements - Target Selector
    const targetSelectorContainer = document.getElementById('target-selector-container');
    const targetRadios = document.querySelectorAll('input[name="targetDoc"]');

    // Elements - Tools
    const btnZoomIn = document.getElementById('btn-zoom-in');
    const btnZoomOut = document.getElementById('btn-zoom-out');
    const btnRotateLeft = document.getElementById('btn-rotate-left');
    const btnRotateRight = document.getElementById('btn-rotate-right');
    const brightnessSlider = document.getElementById('brightness-slider');
    const brightnessValText = document.getElementById('brightness-val');
    const contrastSlider = document.getElementById('contrast-slider');
    const contrastValText = document.getElementById('contrast-val');
    const grayscaleToggle = document.getElementById('grayscale-toggle');
    const btnReset = document.getElementById('btn-reset');
    const filterBtns = document.querySelectorAll('.filter-btn');
    
    // Elements - Form & PDF
    const notesForm = document.getElementById('notes-form');
    const btnGeneratePdf = document.getElementById('btn-generate-pdf');

    // Only proceed if we are on the Examination page
    if (!workspace) return;

    // Elements - Progress Bar
    const workflowProgress = document.getElementById('workflow-progress');
    const stepBtns = [
        document.getElementById('step1-btn'),
        document.getElementById('step2-btn'),
        document.getElementById('step3-btn'),
        document.getElementById('step4-btn')
    ];
    const stepTexts = [
        document.getElementById('step1-text'),
        document.getElementById('step2-text'),
        document.getElementById('step3-text'),
        document.getElementById('step4-text')
    ];
    let currentWorkflowStep = 1;

    // State Management
    let imageElement = null; // Questioned Document
    let referenceImageElement = null; // Reference Document
    let originalImageSrc = null; // Stored for PDF export

    const defaultState = () => ({
        zoom: 1, 
        rotation: 0, 
        panX: 0,
        panY: 0,
        brightness: 100, 
        contrast: 100, 
        grayscale: false, 
        filter: 'none'
    });

    let states = {
        questioned: defaultState(),
        reference: defaultState()
    };
    
    let currentTarget = 'both'; // 'both', 'questioned', 'reference'

    // -------------------------------------------------------------
    // Workflow Progress Logic
    // -------------------------------------------------------------
    function updateWorkflowProgress(step) {
        if (!workflowProgress || step <= currentWorkflowStep) return;
        currentWorkflowStep = step;
        
        // Update bar width
        const percentages = [0, 33.33, 66.66, 100];
        workflowProgress.style.width = percentages[step - 1] + '%';
        
        // Update buttons and text
        for (let i = 0; i < 4; i++) {
            if (i < step) {
                stepBtns[i].classList.remove('btn-secondary');
                stepBtns[i].classList.add('btn-primary');
                stepTexts[i].classList.add('text-primary');
            }
        }
    }

    // -------------------------------------------------------------
    // Image Input & Layout Setup
    // -------------------------------------------------------------

    btnUpload.addEventListener('click', () => fileInput.click());
    btnUploadRef.addEventListener('click', () => fileRefInput.click());

    fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file && (file.type === 'image/jpeg' || file.type === 'image/png')) {
            const reader = new FileReader();
            reader.onload = (event) => loadImage(event.target.result);
            reader.readAsDataURL(file);
        }
    });

    fileRefInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file && (file.type === 'image/jpeg' || file.type === 'image/png')) {
            const reader = new FileReader();
            reader.onload = (event) => loadReferenceImage(event.target.result);
            reader.readAsDataURL(file);
        }
    });

    // Handle Camera Capture
    btnCamera.addEventListener('click', async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
            
            // UI Overlay for camera
            const overlay = document.createElement('div');
            overlay.style.position = 'fixed';
            overlay.style.top = '0';
            overlay.style.left = '0';
            overlay.style.width = '100vw';
            overlay.style.height = '100vh';
            overlay.style.backgroundColor = 'rgba(0,0,0,0.9)';
            overlay.style.zIndex = '9999';
            overlay.style.display = 'flex';
            overlay.style.flexDirection = 'column';
            overlay.style.alignItems = 'center';
            overlay.style.justifyContent = 'center';

            const video = document.createElement('video');
            video.srcObject = stream;
            video.setAttribute('playsinline', true);
            video.style.maxWidth = '90vw';
            video.style.maxHeight = '70vh';
            video.style.border = '2px solid white';
            video.style.borderRadius = '8px';
            video.play();

            const captureBtn = document.createElement('button');
            captureBtn.className = 'btn btn-primary btn-lg mt-3';
            captureBtn.innerHTML = '<i class="fa-solid fa-camera"></i> Capture';

            const closeBtn = document.createElement('button');
            closeBtn.className = 'btn btn-outline-light mt-2';
            closeBtn.innerText = 'Cancel';

            overlay.appendChild(video);
            overlay.appendChild(captureBtn);
            overlay.appendChild(closeBtn);
            document.body.appendChild(overlay);

            captureBtn.addEventListener('click', () => {
                const canvas = document.createElement('canvas');
                canvas.width = video.videoWidth;
                canvas.height = video.videoHeight;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                
                stream.getTracks().forEach(track => track.stop());
                document.body.removeChild(overlay);
                loadImage(canvas.toDataURL('image/jpeg'));
            });

            closeBtn.addEventListener('click', () => {
                stream.getTracks().forEach(track => track.stop());
                document.body.removeChild(overlay);
            });

        } catch (err) {
            alert('Unable to access camera: ' + err.message);
        }
    });

    function setupImageElement(imgElement) {
        imgElement.style.flex = '1';
        imgElement.style.minWidth = '0';
        imgElement.style.objectFit = 'contain';
        imgElement.style.transition = 'transform 0.2s ease, filter 0.2s ease';
        imgElement.classList.add('image-active');
        imgElement.style.touchAction = 'none'; // Prevent browser scrolling when dragging
        
        // Add click listener to select target
        imgElement.addEventListener('pointerdown', (e) => {
            if (!referenceImageElement) return; // Ignore if only one image
            
            if (e.target === imageElement) {
                document.getElementById('target-questioned').checked = true;
                currentTarget = 'questioned';
            } else {
                document.getElementById('target-reference').checked = true;
                currentTarget = 'reference';
            }
            syncUIFromState();
            updateImageSelectionUI();
        });

        // Panning Logic
        let isDragging = false;
        let startX, startY;

        imgElement.addEventListener('pointerdown', (e) => {
            isDragging = true;
            startX = e.clientX;
            startY = e.clientY;
            imgElement.setPointerCapture(e.pointerId);
            imgElement.style.transition = 'none'; // Disable transition for smooth dragging
        });

        imgElement.addEventListener('pointermove', (e) => {
            if (!isDragging) return;
            e.preventDefault();
            
            const dx = e.clientX - startX;
            const dy = e.clientY - startY;
            startX = e.clientX;
            startY = e.clientY;

            // Apply dx/dy to the active state(s)
            let isQuestioned = (imgElement === imageElement);
            
            if (currentTarget === 'both') {
                 states.questioned.panX += dx;
                 states.questioned.panY += dy;
                 states.reference.panX += dx;
                 states.reference.panY += dy;
            } else if (currentTarget === 'questioned' && isQuestioned) {
                 states.questioned.panX += dx;
                 states.questioned.panY += dy;
            } else if (currentTarget === 'reference' && !isQuestioned) {
                 states.reference.panX += dx;
                 states.reference.panY += dy;
            } else if (currentTarget === 'questioned' && !isQuestioned) {
                 // Trying to drag reference while questioned is selected, apply to ref
                 states.reference.panX += dx;
                 states.reference.panY += dy;
            } else if (currentTarget === 'reference' && isQuestioned) {
                 // Trying to drag questioned while reference is selected, apply to quest
                 states.questioned.panX += dx;
                 states.questioned.panY += dy;
            }

            applyEnhancements();
        });

        imgElement.addEventListener('pointerup', (e) => {
            isDragging = false;
            imgElement.releasePointerCapture(e.pointerId);
            imgElement.style.transition = 'transform 0.2s ease, filter 0.2s ease';
        });

        imgElement.addEventListener('pointercancel', (e) => {
            isDragging = false;
            imgElement.releasePointerCapture(e.pointerId);
            imgElement.style.transition = 'transform 0.2s ease, filter 0.2s ease';
        });
        
        return imgElement;
    }

    function loadImage(src) {
        originalImageSrc = src;
        
        if (!imageElement) {
            imageElement = document.createElement('img');
            setupImageElement(imageElement);
            workspace.appendChild(imageElement);
        }
        
        imageElement.src = src;
        placeholderText.style.display = 'none';
        
        updateWorkflowProgress(2); // Move to Step 2
        
        resetEnhancements();
        enableTools();
    }

    function loadReferenceImage(src) {
        if (!imageElement) {
            alert("Please upload a Questioned Document first.");
            return;
        }

        if (!referenceImageElement) {
            referenceImageElement = document.createElement('img');
            setupImageElement(referenceImageElement);
            
            // Adjust workspace for mobile-responsive side-by-side
            workspace.classList.add('workspace-compare');
            
            // Insert Reference before Questioned
            workspace.insertBefore(referenceImageElement, imageElement);
            
            // Show target selector toggle
            targetSelectorContainer.classList.remove('d-none');
            
            // Reset state for new reference
            states.reference = defaultState();
        }
        referenceImageElement.src = src;
        
        updateImageSelectionUI();
        applyEnhancements();
    }

    function enableTools() {
        btnZoomIn.disabled = false;
        btnZoomOut.disabled = false;
        btnRotateLeft.disabled = false;
        btnRotateRight.disabled = false;
        brightnessSlider.disabled = false;
        contrastSlider.disabled = false;
        grayscaleToggle.disabled = false;
        btnReset.disabled = false;
        btnGeneratePdf.disabled = false;
        filterBtns.forEach(btn => btn.disabled = false);
    }

    // -------------------------------------------------------------
    // Target Selection & UI Sync
    // -------------------------------------------------------------

    targetRadios.forEach(radio => {
        radio.addEventListener('change', (e) => {
            currentTarget = e.target.value;
            syncUIFromState();
            updateImageSelectionUI();
        });
    });

    function updateImageSelectionUI() {
        if (!referenceImageElement) return;
        
        // Remove active class
        imageElement.classList.remove('image-active');
        imageElement.classList.add('image-inactive');
        referenceImageElement.classList.remove('image-active');
        referenceImageElement.classList.add('image-inactive');

        // Apply active class based on target
        if (currentTarget === 'questioned' || currentTarget === 'both') {
            imageElement.classList.remove('image-inactive');
            imageElement.classList.add('image-active');
        }
        if (currentTarget === 'reference' || currentTarget === 'both') {
            referenceImageElement.classList.remove('image-inactive');
            referenceImageElement.classList.add('image-active');
        }
    }

    // Synchronize the sidebar sliders and toggles with the active target's state
    function syncUIFromState() {
        // If 'both' is selected, we usually display the state of the 'questioned' document
        const refState = currentTarget === 'reference' ? states.reference : states.questioned;
        
        brightnessSlider.value = refState.brightness;
        brightnessValText.innerText = `${refState.brightness}%`;
        
        contrastSlider.value = refState.contrast;
        contrastValText.innerText = `${refState.contrast}%`;
        
        grayscaleToggle.checked = refState.grayscale;
        
        filterBtns.forEach(btn => btn.classList.remove('active', 'border-2'));
        const activeBtn = document.querySelector(`[data-filter="${refState.filter}"]`);
        if (activeBtn) activeBtn.classList.add('active', 'border-2');
    }

    function updateState(key, value) {
        if (currentTarget === 'both' || currentTarget === 'questioned') {
            states.questioned[key] = value;
        }
        if (currentTarget === 'both' || currentTarget === 'reference') {
            states.reference[key] = value;
        }
        applyEnhancements();
    }
    
    function applyStateToElement(imgEl, state) {
        let filterStr = `brightness(${state.brightness}%) contrast(${state.contrast}%) ${state.grayscale ? 'grayscale(100%)' : ''}`;
        
        if (state.filter === 'invert') filterStr += ' invert(100%)';
        else if (state.filter === 'red') filterStr += ' url(#filter-red)';
        else if (state.filter === 'green') filterStr += ' url(#filter-green)';
        else if (state.filter === 'blue') filterStr += ' url(#filter-blue)';
        
        imgEl.style.filter = filterStr;
        imgEl.style.transform = `translate(${state.panX}px, ${state.panY}px) scale(${state.zoom}) rotate(${state.rotation}deg)`;
    }

    function applyEnhancements() {
        if (imageElement) {
            applyStateToElement(imageElement, states.questioned);
        }
        if (referenceImageElement) {
            applyStateToElement(referenceImageElement, states.reference);
        }
    }

    function resetEnhancements() {
        if (currentTarget === 'both' || currentTarget === 'questioned') {
            states.questioned = defaultState();
        }
        if (currentTarget === 'both' || currentTarget === 'reference') {
            states.reference = defaultState();
        }
        
        syncUIFromState();
        applyEnhancements();
    }

    // -------------------------------------------------------------
    // Tool Event Listeners
    // -------------------------------------------------------------

    btnZoomIn.addEventListener('click', () => {
        if (currentTarget === 'both' || currentTarget === 'questioned') states.questioned.zoom += 0.2;
        if (currentTarget === 'both' || currentTarget === 'reference') states.reference.zoom += 0.2;
        applyEnhancements();
    });
    
    btnZoomOut.addEventListener('click', () => {
        if (currentTarget === 'both' || currentTarget === 'questioned') states.questioned.zoom = Math.max(0.2, states.questioned.zoom - 0.2);
        if (currentTarget === 'both' || currentTarget === 'reference') states.reference.zoom = Math.max(0.2, states.reference.zoom - 0.2);
        applyEnhancements();
    });

    btnRotateLeft.addEventListener('click', () => {
        if (currentTarget === 'both' || currentTarget === 'questioned') states.questioned.rotation -= 90;
        if (currentTarget === 'both' || currentTarget === 'reference') states.reference.rotation -= 90;
        applyEnhancements();
    });

    btnRotateRight.addEventListener('click', () => {
        if (currentTarget === 'both' || currentTarget === 'questioned') states.questioned.rotation += 90;
        if (currentTarget === 'both' || currentTarget === 'reference') states.reference.rotation += 90;
        applyEnhancements();
    });

    brightnessSlider.addEventListener('input', (e) => {
        brightnessValText.innerText = `${e.target.value}%`;
        updateState('brightness', e.target.value);
    });

    contrastSlider.addEventListener('input', (e) => {
        contrastValText.innerText = `${e.target.value}%`;
        updateState('contrast', e.target.value);
    });

    grayscaleToggle.addEventListener('change', (e) => {
        updateState('grayscale', e.target.checked);
    });

    filterBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const filterVal = e.currentTarget.getAttribute('data-filter');
            updateState('filter', filterVal);
            syncUIFromState();
        });
    });

    btnReset.addEventListener('click', resetEnhancements);

    // -------------------------------------------------------------
    // Report Generation (Milestone 4)
    // -------------------------------------------------------------

    // Trigger Step 3 when user starts typing in notes
    notesForm.addEventListener('input', () => {
        updateWorkflowProgress(3);
    });

    notesForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const examinerName = document.getElementById('examiner-name').value;
        const documentType = document.getElementById('document-type').value;
        const findings = document.getElementById('findings').value;
        const remarks = document.getElementById('remarks').value;
        generatePDF(examinerName, documentType, findings, remarks);
    });

    async function generatePDF(examinerName, documentType, findings, remarks) {
        if (!imageElement) return;

        const originalBtnText = btnGeneratePdf.innerHTML;
        btnGeneratePdf.innerHTML = '<i class="fa-solid fa-spinner fa-spin me-2"></i> Generating...';
        btnGeneratePdf.disabled = true;

        try {
            // Note: PDF currently exports the Questioned Document based on requirements.
            const exportImgData = await getProcessedImageDataUrl(originalImageSrc, states.questioned);

            const { jsPDF } = window.jspdf;
            const doc = new jsPDF();

            // Header
            doc.setFont('helvetica');
            doc.setFontSize(22);
            doc.setTextColor(10, 25, 47);
            doc.text('DOCU-EXAM PRO', 105, 20, { align: 'center' });
            
            doc.setFontSize(14);
            doc.text('Document Examination Report', 105, 30, { align: 'center' });
            
            doc.setDrawColor(204, 204, 204);
            doc.line(20, 35, 190, 35);

            // Metadata
            const now = new Date();
            doc.setFontSize(10);
            doc.setTextColor(50, 50, 50);
            doc.text(`Date: ${now.toLocaleDateString()}`, 20, 45);
            doc.text(`Time: ${now.toLocaleTimeString()}`, 130, 45);
            doc.text(`Examiner: ${examinerName}`, 20, 52);
            doc.text(`Document Type: ${documentType}`, 130, 52);

            // Export Image
            const imgProps = doc.getImageProperties(exportImgData);
            const pdfWidth = 170;
            const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
            
            const finalHeight = Math.min(pdfHeight, 100);
            const finalWidth = (imgProps.width * finalHeight) / imgProps.height;
            const xOffset = (210 - finalWidth) / 2;

            doc.addImage(exportImgData, 'JPEG', xOffset, 60, finalWidth, finalHeight);

            // Findings Section
            let cursorY = 60 + finalHeight + 15;
            
            doc.setFontSize(12);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(10, 25, 47);
            doc.text('Examination Findings (Questioned Document)', 20, cursorY);
            
            cursorY += 8;
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(10);
            doc.setTextColor(50, 50, 50);
            
            const splitFindings = doc.splitTextToSize(findings, 170);
            doc.text(splitFindings, 20, cursorY);
            
            cursorY += (splitFindings.length * 5) + 10;

            // Remarks Section
            if (remarks.trim() !== '') {
                if (cursorY > 260) {
                    doc.addPage();
                    cursorY = 20;
                }
                
                doc.setFontSize(12);
                doc.setFont('helvetica', 'bold');
                doc.setTextColor(10, 25, 47);
                doc.text('Additional Remarks', 20, cursorY);
                
                cursorY += 8;
                doc.setFont('helvetica', 'normal');
                doc.setFontSize(10);
                doc.setTextColor(50, 50, 50);
                
                const splitRemarks = doc.splitTextToSize(remarks, 170);
                doc.text(splitRemarks, 20, cursorY);
            }

            // Footer
            const pageCount = doc.internal.getNumberOfPages();
            for (let i = 1; i <= pageCount; i++) {
                doc.setPage(i);
                doc.setFontSize(8);
                doc.setTextColor(150, 150, 150);
                doc.text(`Generated by DOCU-EXAM PRO - Page ${i} of ${pageCount}`, 105, 290, { align: 'center' });
            }

            doc.save(`DocuExamReport_${Date.now()}.pdf`);
            updateWorkflowProgress(4); // Move to Step 4

        } catch (error) {
            console.error('PDF Generation Error:', error);
            alert('There was an error generating the PDF report. See console for details.');
        } finally {
            btnGeneratePdf.innerHTML = originalBtnText;
            btnGeneratePdf.disabled = false;
        }
    }

    // Helper to draw the CSS-filtered and transformed image to a canvas for export
    function getProcessedImageDataUrl(src, state) {
        return new Promise((resolve) => {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            
            const img = new Image();
            img.crossOrigin = 'Anonymous';
            img.onload = () => {
                let finalWidth = img.width;
                let finalHeight = img.height;
                const normalizedRotation = Math.abs(state.rotation % 360);
                if (normalizedRotation === 90 || normalizedRotation === 270) {
                    finalWidth = img.height;
                    finalHeight = img.width;
                }

                canvas.width = finalWidth * state.zoom;
                canvas.height = finalHeight * state.zoom;

                ctx.translate(canvas.width / 2, canvas.height / 2);
                ctx.rotate((state.rotation * Math.PI) / 180);
                ctx.scale(state.zoom, state.zoom);

                let filterStr = `brightness(${state.brightness}%) contrast(${state.contrast}%) ${state.grayscale ? 'grayscale(100%)' : ''}`;
                
                if (state.filter === 'invert') {
                    filterStr += ' invert(100%)';
                } else if (state.filter === 'red' || state.filter === 'green' || state.filter === 'blue') {
                    filterStr += ` url(#filter-${state.filter})`;
                }
                
                ctx.filter = filterStr;
                ctx.drawImage(img, -img.width / 2, -img.height / 2);

                resolve(canvas.toDataURL('image/jpeg', 0.9));
            };
            img.src = src;
        });
    }
});
