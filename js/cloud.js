/* Avatar Math World — sincronização na nuvem via Supabase REST */
window.AMW = window.AMW || {};
(function (A) {
  'use strict';

  var URL_BASE = 'https://nmcaxsyrxttwkeaapsai.supabase.co/rest/v1/amw_saves';
  var API_KEY = 'sb_publishable_qcWPjoohXA9AvzYewv-frg_gDz-LTtx';

  var pushTimer = null;
  var status = { state: 'idle', lastSync: null, error: null };

  function norm(s) {
    return String(s || '').trim().toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  function makeKey(name, familyCode) {
    var n = norm(name);
    if (!n) return '';
    var fc = norm(familyCode);
    return fc ? (n + '::' + fc) : n;
  }

  function currentKey() {
    if (!A.state || !A.state.player || !A.state.player.name) return '';
    return makeKey(A.state.player.name, A.state.familyCode);
  }

  function headers(extra) {
    var h = {
      'apikey': API_KEY,
      'Authorization': 'Bearer ' + API_KEY,
      'Content-Type': 'application/json'
    };
    if (extra) {
      for (var k in extra) if (Object.prototype.hasOwnProperty.call(extra, k)) h[k] = extra[k];
    }
    return h;
  }

  function fetchByKey(key) {
    if (!key) return Promise.resolve(null);
    var url = URL_BASE + '?profile_key=eq.' + encodeURIComponent(key) + '&select=profile_key,data,updated_at';
    return fetch(url, { method: 'GET', headers: headers() })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (rows) {
        return (rows && rows.length) ? rows[0] : null;
      });
  }

  function pushNow() {
    var key = currentKey();
    if (!key || !A.state || !A.state.onboarded) return Promise.resolve(false);
    status.state = 'syncing';
    status.error = null;
    var payload = {
      profile_key: key,
      player_name: A.state.player.name,
      data: A.state,
      updated_at: A.state.updatedAt || new Date().toISOString()
    };
    return fetch(URL_BASE + '?on_conflict=profile_key', {
      method: 'POST',
      headers: headers({ 'Prefer': 'resolution=merge-duplicates,return=minimal' }),
      body: JSON.stringify(payload)
    }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      status.state = 'ok';
      status.lastSync = new Date().toISOString();
      return true;
    }).catch(function (err) {
      status.state = 'error';
      status.error = err.message || 'Erro de rede';
      return false;
    });
  }

  function schedulePush() {
    if (!A.state || !A.state.onboarded || !currentKey()) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(pushNow, 1200);
  }

  function pullIfNewer() {
    var key = currentKey();
    if (!key || !A.state || !A.state.onboarded) return Promise.resolve(false);
    return fetchByKey(key).then(function (row) {
      if (!row || !row.data) return false;
      var remoteTs = Date.parse(row.updated_at || row.data.updatedAt || 0) || 0;
      var localTs = Date.parse(A.state.updatedAt || 0) || 0;
      status.state = 'ok';
      status.lastSync = new Date().toISOString();
      if (remoteTs > localTs + 1000) {
        A.Store.replace(row.data, { skipCloudPush: true });
        if (A.HUD) A.HUD.update();
        return true;
      }
      return false;
    }).catch(function (err) {
      status.state = 'error';
      status.error = err.message || 'Offline';
      return false;
    });
  }

  A.Cloud = {
    makeKey: makeKey,
    currentKey: currentKey,
    fetchByKey: fetchByKey,
    pushNow: pushNow,
    schedulePush: schedulePush,
    pullIfNewer: pullIfNewer,
    getStatus: function () { return status; }
  };
})(window.AMW);
