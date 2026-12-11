export function renderHubClientScript(options: {
  previewMode?: boolean;
}): string {
  const isPreview = Boolean(options.previewMode);

  return `<script>
    (function(){
      var root = document.querySelector('[data-hub-slug]');
      if (!root) return;
      var slug = root.getAttribute('data-hub-slug');
      var shortUrl = root.getAttribute('data-short-url') || window.location.href;
      var isPreview = ${isPreview ? "true" : "false"};

      function sendHubBeacon(subLinkId) {
        if (isPreview || !subLinkId || !slug) return;
        var url = '/api/v1/slug/' + encodeURIComponent(slug) + '/hub-click';
        var payload = JSON.stringify({ subLinkId: subLinkId });
        if (navigator.sendBeacon) {
          var blob = new Blob([payload], { type: 'application/json' });
          navigator.sendBeacon(url, blob);
        } else {
          fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload, keepalive: true }).catch(function(){});
        }
      }

      var fallbackImgs = root.querySelectorAll('img[data-fallback-img]');
      fallbackImgs.forEach(function(img){
        function showFallback() {
          var box = img.parentElement;
          if (!box) return;
          img.style.display = 'none';
          var fb = box.querySelector('[data-img-fallback]');
          if (fb) fb.hidden = false;
        }
        img.addEventListener('error', showFallback);
        if (img.complete && img.naturalWidth === 0) {
          showFallback();
        }
      });

      var copyBtn = document.getElementById('copy-hub-link');
      if (copyBtn && navigator.clipboard) {
        copyBtn.addEventListener('click', function(){
          navigator.clipboard.writeText(shortUrl).then(function(){
            copyBtn.textContent = 'Copied!';
            setTimeout(function(){ copyBtn.textContent = 'Copy link'; }, 1800);
          }).catch(function(){});
        });
      }

      var anchors = root.querySelectorAll('a[data-sub-link-id]');
      anchors.forEach(function(anchor){
        anchor.addEventListener('click', function(e){
          if (isPreview) {
            e.preventDefault();
            return;
          }
          sendHubBeacon(anchor.getAttribute('data-sub-link-id'));
        });
      });

      if (isPreview) {
        var navLinks = root.querySelectorAll('a[href]');
        navLinks.forEach(function(a){
          a.addEventListener('click', function(e){ e.preventDefault(); });
        });
      }

      var facades = root.querySelectorAll('button[data-embed-facade]');
      facades.forEach(function(btn){
        btn.addEventListener('click', function(){
          var src = btn.getAttribute('data-embed-src') || '';
          var kind = btn.getAttribute('data-embed-kind') || '';
          var subLinkId = btn.getAttribute('data-sub-link-id') || '';
          var embedTitle = btn.getAttribute('data-embed-title') || 'Embedded media';
          var isAllowedYoutube = kind === 'youtube' && src.indexOf('https://www.youtube-nocookie.com/embed/') === 0;
          if (!isAllowedYoutube) return;

          sendHubBeacon(subLinkId);

          var iframe = document.createElement('iframe');
          iframe.src = src;
          iframe.title = embedTitle;
          iframe.loading = 'lazy';
          iframe.referrerPolicy = 'strict-origin-when-cross-origin';
          iframe.className = 'embed-iframe-yt';
          iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen';
          iframe.allowFullscreen = true;

          var slot = btn.closest('[data-embed-slot]');
          if (slot) {
            slot.textContent = '';
            slot.appendChild(iframe);
          }
        });
      });

      var codeButtons = root.querySelectorAll('button[data-copy-code]');
      codeButtons.forEach(function(btn){
        btn.addEventListener('click', function(){
          var subLinkId = btn.getAttribute('data-sub-link-id');
          sendHubBeacon(subLinkId);
          var card = btn.closest('.code-card');
          var codeEl = card ? card.querySelector('code') : null;
          var text = codeEl ? (codeEl.textContent || '') : '';
          if (text && navigator.clipboard) {
            navigator.clipboard.writeText(text).then(function(){
              btn.textContent = 'Copied!';
              setTimeout(function(){ btn.textContent = 'Copy'; }, 1800);
            }).catch(function(){});
          }
        });
      });

      // Accessible Lightbox Dialog for Screenshot Gallery
      var lightbox = document.querySelector('[data-hub-lightbox]');
      var triggers = Array.prototype.slice.call(root.querySelectorAll('[data-lightbox-open]'));
      if (lightbox && triggers.length > 0) {
        var lbImg = lightbox.querySelector('[data-lb-img]');
        var lbTitle = lightbox.querySelector('[data-lb-title]');
        var lbCounter = lightbox.querySelector('[data-lb-counter]');
        var lbCaption = lightbox.querySelector('[data-lb-caption]');
        var lbPrev = lightbox.querySelector('[data-lb-prev]');
        var lbNext = lightbox.querySelector('[data-lb-next]');
        var lbClose = lightbox.querySelector('[data-lb-close]');
        var currentIndex = 0;
        var lastTrigger = null;

        function showSlide(index) {
          if (index < 0) index = triggers.length - 1;
          if (index >= triggers.length) index = 0;
          currentIndex = index;
          var btn = triggers[index];
          if (!btn || !lbImg) return;
          lbImg.src = btn.getAttribute('data-lightbox-src') || '';
          lbImg.alt = btn.getAttribute('data-lightbox-alt') || '';
          lbImg.hidden = false;
          if (lbTitle) lbTitle.textContent = btn.getAttribute('data-lightbox-title') || 'Screenshot';
          if (lbCounter) lbCounter.textContent = (index + 1) + ' / ' + triggers.length;
          var cap = btn.getAttribute('data-lightbox-caption') || '';
          if (lbCaption) {
            lbCaption.textContent = cap;
            lbCaption.hidden = !cap;
          }
          if (lbPrev) lbPrev.disabled = triggers.length <= 1;
          if (lbNext) lbNext.disabled = triggers.length <= 1;
        }

        function closeLightbox() {
          if (lightbox.close) lightbox.close();
          else lightbox.removeAttribute('open');
          if (lastTrigger && lastTrigger.focus) lastTrigger.focus();
        }

        triggers.forEach(function(btn, idx){
          btn.addEventListener('click', function(){
            lastTrigger = btn;
            showSlide(idx);
            if (lightbox.showModal) lightbox.showModal();
            else lightbox.setAttribute('open', 'true');
          });
        });

        if (lbPrev) lbPrev.addEventListener('click', function(){ showSlide(currentIndex - 1); });
        if (lbNext) lbNext.addEventListener('click', function(){ showSlide(currentIndex + 1); });
        if (lbClose) lbClose.addEventListener('click', closeLightbox);

        lightbox.addEventListener('click', function(e){
          if (e.target === lightbox) closeLightbox();
        });
        lightbox.addEventListener('keydown', function(e){
          if (e.key === 'ArrowLeft') showSlide(currentIndex - 1);
          else if (e.key === 'ArrowRight') showSlide(currentIndex + 1);
          else if (e.key === 'Escape') {
            e.preventDefault();
            closeLightbox();
          }
        });
      }

      var copyNoteBtns = root.querySelectorAll('[data-copy-note]');
      copyNoteBtns.forEach(function(btn){
        btn.addEventListener('click', function(){
          var text = btn.getAttribute('data-note-body') || '';
          var subLinkId = btn.getAttribute('data-sub-link-id');
          if (subLinkId) sendHubBeacon(subLinkId);
          if (text && navigator.clipboard) {
            navigator.clipboard.writeText(text).then(function(){
              btn.textContent = 'Copied!';
              setTimeout(function(){ btn.textContent = 'Copy'; }, 1800);
            }).catch(function(){});
          }
        });
      });

      var noteDialog = document.querySelector('[data-hub-note-dialog]');
      var noteOpenBtns = root.querySelectorAll('[data-note-open]');
      if (noteDialog && noteOpenBtns.length > 0) {
        var noteModalTitle = noteDialog.querySelector('[data-note-modal-title]');
        var noteModalBody = noteDialog.querySelector('[data-note-modal-body]');
        var noteModalCopy = noteDialog.querySelector('[data-note-modal-copy]');
        var noteModalClose = noteDialog.querySelector('[data-note-modal-close]');
        var lastNoteTrigger = null;

        function closeNoteModal() {
          if (noteDialog.close) noteDialog.close();
          else noteDialog.removeAttribute('open');
          if (lastNoteTrigger && lastNoteTrigger.focus) lastNoteTrigger.focus();
        }

        noteOpenBtns.forEach(function(btn){
          btn.addEventListener('click', function(){
            lastNoteTrigger = btn;
            var subLinkId = btn.getAttribute('data-sub-link-id');
            if (subLinkId) sendHubBeacon(subLinkId);
            if (noteModalTitle) noteModalTitle.textContent = btn.getAttribute('data-note-title') || 'Note';
            if (noteModalBody) noteModalBody.textContent = btn.getAttribute('data-note-body') || '';
            if (noteDialog.showModal) noteDialog.showModal();
            else noteDialog.setAttribute('open', 'true');
          });
        });

        if (noteModalCopy) {
          noteModalCopy.addEventListener('click', function(){
            var text = noteModalBody ? (noteModalBody.textContent || '') : '';
            if (text && navigator.clipboard) {
              navigator.clipboard.writeText(text).then(function(){
                noteModalCopy.textContent = 'Copied!';
                setTimeout(function(){ noteModalCopy.textContent = 'Copy'; }, 1800);
              }).catch(function(){});
            }
          });
        }
        if (noteModalClose) noteModalClose.addEventListener('click', closeNoteModal);
        noteDialog.addEventListener('click', function(e){
          if (e.target === noteDialog) closeNoteModal();
        });
      }
    })();
  </script>`;
}
