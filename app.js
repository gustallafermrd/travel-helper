/* -------------------------
       UTIL: mostrar error / salida
    --------------------------*/
    const setOut = (id, text, root = document) => {
      const el = root.getElementById ? root.getElementById(id) : root.querySelector(`#${id}`);
      if (el) el.innerHTML = text;
    };

    /* -------------------------
       1) COTIZADOR USD -> ARS
    --------------------------*/
    document.getElementById('cot_btn').addEventListener('click', async () => {
      const montoEl = document.querySelector ? document.querySelector('#cot_monto') : document.getElementById('cot_monto');
      const monto = Number(montoEl?.value);
      const outId = 'cot_out';
      if (!monto || monto < 1 || monto > 1000) {
        setOut(outId, 'Ingresa un monto entre 1 y 1000 USD.', document);
        return;
      }
      setOut(outId, 'Consultando tasa...', document);
      try {
        const res = await fetch(`https://api.exchangerate.host/latest?base=USD&symbols=ARS`);
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const data = await res.json();
        const tasa = data?.rates?.ARS;
        if (!tasa) throw new Error('Tasa no disponible');
        const total = monto * tasa;
        setOut(outId, `1 USD = ${tasa.toFixed(2)} ARS<br>${monto} USD ≈ <b>${total.toLocaleString('es-AR',{minimumFractionDigits:2})} ARS</b>`, document);
      } catch (e) {
        setOut(outId, 'Error al obtener la cotización: ' + e.message, document);
      }
    });

    /* -------------------------
       2) CALCULADORA DE PROPINAS
    --------------------------*/
    document.getElementById('prop_btn').addEventListener('click', () => {
      const total = Number(document.getElementById('prop_total').value);
      const pct = Number(document.getElementById('prop_pct').value) || 0;
      if (!total || total <= 0) { setOut('prop_out','Ingrese monto válido.', document); return; }
      const prop = (total * pct) / 100;
      const suma = total + prop;
      setOut('prop_out', `Propina: <b>${prop.toFixed(2)}</b><br>Total: <b>${suma.toFixed(2)}</b>`, document);
    });

    /* -------------------------
       3) CONVERSOR DE ZONA HORARIA
       - Lista de zonas útiles
       - Convierte una hora local (input) hacia la zona destino usando offsets
    --------------------------*/
    /* zonas (reutilizadas por initControls) */
    const zonas = [
      "America/Argentina/Buenos_Aires",
      "America/New_York",
      "America/Sao_Paulo",
      "America/Santiago",
      "Europe/Madrid",
      "Europe/London",
      "Asia/Tokyo",
      "America/Los_Angeles",
      "Australia/Sydney"
    ];

    // Detectar zona local y ponerla por defecto en origen
    try {
      const tzLocal = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (zonas.includes(tzLocal)) selOrigen.value = tzLocal;
      document.getElementById('tz_local_time').value = (new Date()).toTimeString().slice(0,5);
    } catch (e) {}

    // parse +HH:MM or -HH:MM -> minutes
    function parseOffsetToMinutes(offsetStr) {
      // ejemplos: "+02:00", "-03:30"
      if (!offsetStr) return 0;
      const sign = offsetStr.startsWith('-') ? -1 : 1;
      const parts = offsetStr.replace('+','').replace('-','').split(':');
      const h = Number(parts[0]||0), m = Number(parts[1]||0);
      return sign * (h * 60 + m);
    }
    async function fetchTZInfo(zone) {
      const url = `https://worldtimeapi.org/api/timezone/${encodeURIComponent(zone)}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('worldtimeapi HTTP ' + res.status);
      return res.json();
    }

    document.getElementById('tz_btn').addEventListener('click', async () => {
      const origen = (document.querySelector('#tz_origen') || document.querySelector('#tz_origen'))?.value;
      const destino = (document.querySelector('#tz_destino') || document.querySelector('#tz_destino'))?.value;
      const localTimeStr = (document.querySelector('#tz_local_time') || document.querySelector('#tz_local_time'))?.value;
      const outId = 'tz_out';
      if (!localTimeStr) { setOut(outId,'Ingrese una hora válida.', document); return; }
      setOut(outId,'Calculando hora de destino...', document);
      try {
        const [infoOrigen, infoDestino] = await Promise.all([fetchTZInfo(origen), fetchTZInfo(destino)]);
        const offsetOrigenMin = parseOffsetToMinutes(infoOrigen.utc_offset);
        const offsetDestinoMin = parseOffsetToMinutes(infoDestino.utc_offset);
        const now = new Date();
        const [h, m] = localTimeStr.split(':').map(Number);
        const localDate = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate(), h, m, 0));
        const utcMs = localDate.getTime() - offsetOrigenMin * 60 * 1000;
        const destMs = utcMs + offsetDestinoMin * 60 * 1000;
        const destDate = new Date(destMs);
        const pad = n => String(n).padStart(2,'0');
        setOut(outId, `Hora en ${origen}: ${localTimeStr}<br>Hora en ${destino}: ${pad(destDate.getHours())}:${pad(destDate.getMinutes())}`, document);
      } catch (e) {
        setOut(outId, 'Error al convertir zonas: ' + e.message, document);
      }
    });

    /* -------------------------
       4) CONVERSOR DE MEDIDAS
    --------------------------*/
    document.getElementById('conv_btn').addEventListener('click', () => {
      const val = Number(document.getElementById('conv_val').value);
      const tipo = (document.getElementById('conv_tipo')?.value);
      if (!val && val !== 0) { setOut('conv_out','Ingresa un valor.', document); return; }
      let res;
      switch(tipo) {
        case 'km_miles': res = val * 0.621371; setOut('conv_out', `${val} km ≈ ${res.toFixed(4)} mi`, document); break;
        case 'miles_km': res = val / 0.621371; setOut('conv_out', `${val} mi ≈ ${res.toFixed(4)} km`, document); break;
        case 'kg_lbs': res = val * 2.20462; setOut('conv_out', `${val} kg ≈ ${res.toFixed(4)} lb`, document); break;
        case 'lbs_kg': res = val / 2.20462; setOut('conv_out', `${val} lb ≈ ${res.toFixed(4)} kg`, document); break;
        case 'c_f': res = (val * 9/5) + 32; setOut('conv_out', `${val} °C ≈ ${res.toFixed(1)} °F`, document); break;
        case 'f_c': res = (val - 32) * 5/9; setOut('conv_out', `${val} °F ≈ ${res.toFixed(1)} °C`, document); break;
      }
    });

    /* -------------------------
       5) CLIMA (wttr.in)
       - Usamos formato simple: https://wttr.in/CITY?format=3
    --------------------------*/
    document.getElementById('clima_btn').addEventListener('click', async () => {
      const city = (document.querySelector('#city_clima')?.value || '').trim();
      const outId = 'clima_out';
      if (!city) { setOut(outId,'Ingrese nombre de ciudad.', document); return; }
      setOut(outId,'Consultando clima...', document);
      try {
        const url = `https://wttr.in/${encodeURIComponent(city)}?format=3`;
        const res = await fetch(url);
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const txt = await res.text();
        setOut(outId, txt, document);
      } catch (e) {
        setOut(outId, 'Error al consultar clima: ' + e.message, document);
      }
    });

    /* -------------------------
       6) PRESUPUESTO DIARIO
    --------------------------*/
    document.getElementById('pres_btn').addEventListener('click', () => {
      const total = Number(document.getElementById('pres_total').value);
      const days = Number(document.getElementById('pres_days').value);
      if (!total || total <= 0 || !days || days <= 0) { setOut('pres_out','Ingrese total y días válidos.', document); return; }
      const perDay = total / days;
      setOut('pres_out', `Presupuesto por día: <b>${perDay.toFixed(2)}</b>`, document);
    });

    /* -------------------------
       7) DIVISOR DE CUENTA
    --------------------------*/
    document.getElementById('split_btn').addEventListener('click', () => {
      const total = Number(document.getElementById('split_total').value);
      const people = Number(document.getElementById('split_people').value);
      if (!total || total <= 0 || !people || people < 1) { setOut('split_out','Ingrese total y cantidad válidos.', document); return; }
      const per = total / people;
      setOut('split_out', `Cada persona paga: <b>${per.toFixed(2)}</b>`, document);
    });

    /* -------------------------
       8) FRASES ÚTILES
    --------------------------*/
    document.getElementById('frase_btn').addEventListener('click', () => {
      const lang = (document.querySelector('#lang_frase')?.value) || 'en';
      const arr = frases[lang] || [];
      setOut('frase_out', `<ul class="phrases">${arr.map(s => `<li>${s}</li>`).join('')}</ul>`, document);
    });

    /* -------------------------
       Pequeña mejora: ejecutar cotizador al cargar (opcional)
    --------------------------*/
    // Autodetect: mostrar tasa base al cargar
    (async function initShowRate(){
      try {
        const res = await fetch('https://api.exchangerate.host/latest?base=USD&symbols=ARS');
        if (!res.ok) return;
        const data = await res.json();
        const tasa = data?.rates?.ARS;
        if (tasa) {
          setOut('cot_out', `1 USD = ${tasa.toFixed(2)} ARS<br>Ingresa un monto y pulsa Convertir.`);
        }
      } catch(e){}
    })();


    /* Inicializador: agrega listeners a los controles encontrados dentro de `root`.
       Llamar initControls(document) al inicio y initControls(clone) después de clonar al modal. */
    function initControls(root = document) {
      // COTIZADOR
      const cotBtn = (root.getElementById ? root.getElementById('cot_btn') : root.querySelector('#cot_btn'));
      if (cotBtn && !cotBtn.__attached) {
        cotBtn.__attached = true;
        cotBtn.addEventListener('click', async () => {
          const montoEl = root.querySelector ? root.querySelector('#cot_monto') : document.getElementById('cot_monto');
          const monto = Number(montoEl?.value);
          const outId = 'cot_out';
          if (!monto || monto < 1 || monto > 1000) {
            setOut(outId, 'Ingresa un monto entre 1 y 1000 USD.', root);
            return;
          }
          setOut(outId, 'Consultando tasa...', root);
          try {
            const res = await fetch(`https://api.exchangerate.host/latest?base=USD&symbols=ARS`);
            if (!res.ok) throw new Error('HTTP ' + res.status);
            const data = await res.json();
            const tasa = data?.rates?.ARS;
            if (!tasa) throw new Error('Tasa no disponible');
            const total = monto * tasa;
            setOut(outId, `1 USD = ${tasa.toFixed(2)} ARS<br>${monto} USD ≈ <b>${total.toLocaleString('es-AR',{minimumFractionDigits:2})} ARS</b>`, root);
          } catch (e) {
            setOut(outId, 'Error al obtener la cotización: ' + e.message, root);
          }
        });
      }

      // PROPINAS
      const propBtn = (root.getElementById ? root.getElementById('prop_btn') : root.querySelector('#prop_btn'));
      if (propBtn && !propBtn.__attached) {
        propBtn.__attached = true;
        propBtn.addEventListener('click', () => {
          const total = Number(root.querySelector('#prop_total')?.value);
          const pct = Number(root.querySelector('#prop_pct')?.value) || 0;
          if (!total || total <= 0) { setOut('prop_out','Ingrese monto válido.', root); return; }
          const prop = (total * pct) / 100;
          const suma = total + prop;
          setOut('prop_out', `Propina: <b>${prop.toFixed(2)}</b><br>Total: <b>${suma.toFixed(2)}</b>`, root);
        });
      }

      // ZONAS HORARIAS
      const selOrigen = (root.getElementById ? root.getElementById('tz_origen') : root.querySelector('#tz_origen'));
      const selDestino = (root.getElementById ? root.getElementById('tz_destino') : root.querySelector('#tz_destino'));
      if ((selOrigen || selDestino)) {
        // poblar solo si vacío
        if (selOrigen && selOrigen.options.length === 0) zonas.forEach(z => selOrigen.add(new Option(z, z)));
        if (selDestino && selDestino.options.length === 0) zonas.forEach(z => selDestino.add(new Option(z, z)));
        // detectar zona local y hora por defecto (solo si estamos en document)
        if (root === document) {
          try {
            const tzLocal = Intl.DateTimeFormat().resolvedOptions().timeZone;
            if (zonas.includes(tzLocal) && selOrigen) selOrigen.value = tzLocal;
            const tzLocalTimeEl = document.getElementById('tz_local_time');
            if (tzLocalTimeEl) tzLocalTimeEl.value = (new Date()).toTimeString().slice(0,5);
          } catch(e){}
        }
      }
      const tzBtn = (root.getElementById ? root.getElementById('tz_btn') : root.querySelector('#tz_btn'));
      if (tzBtn && !tzBtn.__attached) {
        tzBtn.__attached = true;
        tzBtn.addEventListener('click', async () => {
          const origen = (root.querySelector('#tz_origen') || document.querySelector('#tz_origen'))?.value;
          const destino = (root.querySelector('#tz_destino') || document.querySelector('#tz_destino'))?.value;
          const localTimeStr = (root.querySelector('#tz_local_time') || document.querySelector('#tz_local_time'))?.value;
          const outId = 'tz_out';
          if (!localTimeStr) { setOut(outId,'Ingrese una hora válida.', root); return; }
          setOut(outId,'Calculando hora de destino...', root);
          try {
            const [infoOrigen, infoDestino] = await Promise.all([fetchTZInfo(origen), fetchTZInfo(destino)]);
            const offsetOrigenMin = parseOffsetToMinutes(infoOrigen.utc_offset);
            const offsetDestinoMin = parseOffsetToMinutes(infoDestino.utc_offset);
            const now = new Date();
            const [h, m] = localTimeStr.split(':').map(Number);
            const localDate = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate(), h, m, 0));
            const utcMs = localDate.getTime() - offsetOrigenMin * 60 * 1000;
            const destMs = utcMs + offsetDestinoMin * 60 * 1000;
            const destDate = new Date(destMs);
            const pad = n => String(n).padStart(2,'0');
            setOut(outId, `Hora en ${origen}: ${localTimeStr}<br>Hora en ${destino}: ${pad(destDate.getHours())}:${pad(destDate.getMinutes())}`, root);
          } catch (e) {
            setOut(outId, 'Error al convertir zonas: ' + e.message, root);
          }
        });
      }

      // CONVERSOR DE MEDIDAS
      const convBtn = (root.getElementById ? root.getElementById('conv_btn') : root.querySelector('#conv_btn'));
      if (convBtn && !convBtn.__attached) {
        convBtn.__attached = true;
        convBtn.addEventListener('click', () => {
          const val = Number(root.querySelector('#conv_val')?.value);
          const tipo = (root.querySelector('#conv_tipo')?.value);
          if (!val && val !== 0) { setOut('conv_out','Ingresa un valor.', root); return; }
          let res;
          switch(tipo) {
            case 'km_miles': res = val * 0.621371; setOut('conv_out', `${val} km ≈ ${res.toFixed(4)} mi`, root); break;
            case 'miles_km': res = val / 0.621371; setOut('conv_out', `${val} mi ≈ ${res.toFixed(4)} km`, root); break;
            case 'kg_lbs': res = val * 2.20462; setOut('conv_out', `${val} kg ≈ ${res.toFixed(4)} lb`, root); break;
            case 'lbs_kg': res = val / 2.20462; setOut('conv_out', `${val} lb ≈ ${res.toFixed(4)} kg`, root); break;
            case 'c_f': res = (val * 9/5) + 32; setOut('conv_out', `${val} °C ≈ ${res.toFixed(1)} °F`, root); break;
            case 'f_c': res = (val - 32) * 5/9; setOut('conv_out', `${val} °F ≈ ${res.toFixed(1)} °C`, root); break;
          }
        });
      }

      // CLIMA
      const climaBtn = (root.getElementById ? root.getElementById('clima_btn') : root.querySelector('#clima_btn'));
      if (climaBtn && !climaBtn.__attached) {
        climaBtn.__attached = true;
        climaBtn.addEventListener('click', async () => {
          const city = (root.querySelector('#city_clima')?.value || '').trim();
          const outId = 'clima_out';
          if (!city) { setOut(outId,'Ingrese nombre de ciudad.', root); return; }
          setOut(outId,'Consultando clima...', root);
          try {
            const url = `https://wttr.in/${encodeURIComponent(city)}?format=3`;
            const res = await fetch(url);
            if (!res.ok) throw new Error('HTTP ' + res.status);
            const txt = await res.text();
            setOut(outId, txt, root);
          } catch (e) {
            setOut(outId, 'Error al consultar clima: ' + e.message, root);
          }
        });
      }

      // PRESUPUESTO
      const presBtn = (root.getElementById ? root.getElementById('pres_btn') : root.querySelector('#pres_btn'));
      if (presBtn && !presBtn.__attached) {
        presBtn.__attached = true;
        presBtn.addEventListener('click', () => {
          const total = Number(root.querySelector('#pres_total')?.value);
          const days = Number(root.querySelector('#pres_days')?.value);
          if (!total || total <= 0 || !days || days <= 0) { setOut('pres_out','Ingrese total y días válidos.', root); return; }
          const perDay = total / days;
          setOut('pres_out', `Presupuesto por día: <b>${perDay.toFixed(2)}</b>`, root);
        });
      }

      // SPLIT
      const splitBtn = (root.getElementById ? root.getElementById('split_btn') : root.querySelector('#split_btn'));
      if (splitBtn && !splitBtn.__attached) {
        splitBtn.__attached = true;
        splitBtn.addEventListener('click', () => {
          const total = Number(root.querySelector('#split_total')?.value);
          const people = Number(root.querySelector('#split_people')?.value);
          if (!total || total <= 0 || !people || people < 1) { setOut('split_out','Ingrese total y cantidad válidos.', root); return; }
          const per = total / people;
          setOut('split_out', `Cada persona paga: <b>${per.toFixed(2)}</b>`, root);
        });
      }

      // FRASES
      const frases = {
        en: ["Hello","Thank you","How much is this?","Where is the bathroom?","Can you help me?"],
        pt: ["Olá","Obrigado/Obrigada","Quanto custa?","Onde fica o banheiro?","Pode me ajudar?"],
        fr: ["Bonjour","Merci","Combien ça coûte ?","Où sont les toilettes ?","Pouvez-vous m'aider ?"],
        es: ["Hola","Gracias","¿Cuánto cuesta?","¿Dónde está el baño?","¿Puede ayudarme?"]
      };
      const fraseBtn = (root.getElementById ? root.getElementById('frase_btn') : root.querySelector('#frase_btn'));
      if (fraseBtn && !fraseBtn.__attached) {
        fraseBtn.__attached = true;
        fraseBtn.addEventListener('click', () => {
          const lang = (root.querySelector('#lang_frase')?.value) || 'en';
          const arr = frases[lang] || [];
          setOut('frase_out', `<ul class="phrases">${arr.map(s => `<li>${s}</li>`).join('')}</ul>`, root);
        });
      }
    }

    /* Mostrar tasa base al cargar (document only) */
    (async function initShowRate(){
      try {
        const res = await fetch('https://api.exchangerate.host/latest?base=USD&symbols=ARS');
        if (!res.ok) return;
        const data = await res.json();
        const tasa = data?.rates?.ARS;
        if (tasa) {
          setOut('cot_out', `1 USD = ${tasa.toFixed(2)} ARS<br>Ingresa un monto y pulsa Convertir.`);
        }
      } catch(e){}
    })();

    /* Inicialización inicial sobre document */
    initControls(document);

    /* -------------------------------------------
       Modal logic: clonar .card-details y re-inicializar
       los controladores dentro del clone
       -------------------------------------------*/
    (function(){
      const modal = document.getElementById('modal');
      const modalBody = document.getElementById('modal-body');
      const modalTitle = document.getElementById('modal-title');
      const closeBtn = document.getElementById('modal-close');

      function openModal(card) {
        const title = card.querySelector('.card-title strong')?.textContent || 'Detalle';
        const details = card.querySelector('.card-details');
        modalTitle.textContent = title;
        modalBody.innerHTML = '';
        const clone = details.cloneNode(true);
        // opcional: remover IDs duplicados (no estrictamente necesario pero evita duplicados en DOM)
        clone.querySelectorAll('[id]').forEach(el => {
          el.id = el.id + '-modal';
        });
        // inicializar controladores dentro del clone
        initControls(clone);
        clone.style.display = 'block';
        clone.setAttribute('aria-hidden', 'false');
        modalBody.appendChild(clone);
        modal.style.display = 'flex';
        modal.setAttribute('aria-hidden','false');
      }

      function closeModal(){
        modal.style.display = 'none';
        modal.setAttribute('aria-hidden','true');
        modalBody.innerHTML = '';
      }

      document.querySelectorAll('.open-modal').forEach(btn => {
        btn.addEventListener('click', () => {
          const card = btn.closest('.card');
          openModal(card);
        });
      });

      closeBtn.addEventListener('click', closeModal);
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal.style.display === 'flex') closeModal();
      });
    })();