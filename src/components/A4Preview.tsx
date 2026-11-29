/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { format } from 'date-fns';
import { CompanyInfo, ClientInfo, ProformaItem, BusinessType } from '../types';
import { getConditions, getConditionsTitle, getAcompteRate, getBusinessTypeLabel } from '../lib/conditions';

interface A4PreviewProps {
  companyInfo: CompanyInfo;
  docType: 'PROFORMA' | 'FACTURE';
  businessType?: BusinessType;
  proformaDate: string;
  proformaNumber: string;
  client: ClientInfo;
  items: ProformaItem[];
  subtotal: number;
  discountPercent: number;
  discountAmount: number;
  total: number;
  mobileView: 'editor' | 'preview';
}

export default function A4Preview({
  companyInfo,
  docType,
  businessType = 'GRAPHISME',
  proformaDate,
  proformaNumber,
  client,
  items,
  subtotal,
  discountPercent,
  discountAmount,
  total,
  mobileView
}: A4PreviewProps) {
  const convertNumberToWords = (n: number): string => {
    const u = ['', 'UN', 'DEUX', 'TROIS', 'QUATRE', 'CINQ', 'SIX', 'SEPT', 'HUIT', 'NEUF',
      'DIX', 'ONZE', 'DOUZE', 'TREIZE', 'QUATORZE', 'QUINZE', 'SEIZE', 'DIX-SEPT', 'DIX-HUIT', 'DIX-NEUF'];
    const t = ['', '', 'VINGT', 'TRENTE', 'QUARANTE', 'CINQUANTE', 'SOIXANTE',
      'SOIXANTE', 'QUATRE-VINGT', 'QUATRE-VINGT'];
    const b100 = (x: number): string => {
      if (x < 20) return u[x];
      const d = Math.floor(x / 10), r = x % 10;
      if (d === 7) return r === 1 ? 'SOIXANTE ET ONZE' : `SOIXANTE-${u[10 + r]}`;
      if (d === 9) return r === 0 ? 'QUATRE-VINGT-DIX' : `QUATRE-VINGT-${u[10 + r]}`;
      return r === 0 ? t[d] : r === 1 && d !== 8 ? `${t[d]} ET UN` : `${t[d]}-${u[r]}`;
    };
    const b1000 = (x: number): string => {
      if (x < 100) return b100(x);
      const h = Math.floor(x / 100), r = x % 100;
      return r === 0 ? (h === 1 ? 'CENT' : `${u[h]} CENT`) : (h === 1 ? `CENT ${b100(r)}` : `${u[h]} CENT ${b100(r)}`);
    };
    if (n === 0) return 'ZERO';
    let s = '';
    const M2 = Math.floor(n / 1_000_000), K = Math.floor((n % 1_000_000) / 1000), R = n % 1000;
    if (M2 > 0) s += M2 === 1 ? 'UN MILLION ' : `${b1000(M2)} MILLIONS `;
    if (K > 0) s += K === 1 ? 'MILLE ' : `${b1000(K)} MILLE `;
    if (R > 0) s += b1000(R);
    return s.trim();
  };

  const acompteRate = getAcompteRate(businessType);
  const acompte = Math.round(total * (acompteRate / 100));
  const conditions = getConditions(docType, businessType);
  const conditionsTitle = getConditionsTitle(businessType);
  const [zoom, setZoom] = useState(1);

  const handleWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.1 : -0.1;
      setZoom((z) => Math.min(2, Math.max(0.5, Number((z + delta).toFixed(2)))));
    }
  };

  return (
    <section
      onWheel={handleWheel}
      className={`flex-1 bg-slate-200/80 flex flex-col items-center justify-start p-2 sm:p-6 md:p-8 overflow-auto relative touch-pan-x touch-pan-y pinch-zoom ${mobileView === 'preview' ? 'flex' : 'hidden lg:flex'}`}
    >
      {/* Barre d'état flottante de l'aperçu + Contrôles de zoom */}
      <div className="mb-3 sm:mb-4 flex items-center gap-2 sm:gap-3 bg-white/90 backdrop-blur-md px-3 sm:px-3.5 py-1.5 rounded-full border border-slate-200/90 shadow-xs text-xs font-medium text-slate-600 animate-fade-in sticky top-0 z-20 shrink-0">
        <span className="flex items-center gap-1.5 font-bold text-slate-800">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span className="hidden sm:inline">Rendu A4 Direct</span>
          <span className="sm:hidden">A4</span>
        </span>
        <span className="text-slate-300 hidden md:inline">•</span>
        <span className="text-[11px] font-mono text-slate-500 hidden md:inline">210 × 297 mm</span>
        <span className="text-slate-300">•</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))))}
            className="w-6 h-6 rounded-full hover:bg-slate-100 flex items-center justify-center font-bold text-slate-700 cursor-pointer"
            title="Dézoomer"
          >
            −
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="px-1.5 py-0.5 rounded hover:bg-slate-100 font-mono text-[11px] font-bold text-slate-700 cursor-pointer min-w-[42px] text-center"
            title="Réinitialiser le zoom (100%)"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2, Number((z + 0.15).toFixed(2))))}
            className="w-6 h-6 rounded-full hover:bg-slate-100 flex items-center justify-center font-bold text-slate-700 cursor-pointer"
            title="Zoomer"
          >
            +
          </button>
        </div>
      </div>

      <div
        className="bg-white paper-shadow ring-1 ring-slate-900/10 rounded-xs flex flex-col relative overflow-hidden @container transition-all shrink-0"
        style={{
          width: `${zoom * 100}%`,
          maxWidth: `${620 * zoom}px`,
          aspectRatio: '1 / 1.4142',
        }}
      >

        {/* ── EN-TÊTE NAVY PLEIN ─────────────────────────────────────── */}
        <div className="relative shrink-0 bg-primary overflow-hidden" style={{ paddingLeft: '8%', paddingRight: '8%', paddingTop: '5.5%', paddingBottom: '5.5%' }}>
          {/* Cercles déco en arrière-plan */}
          <div className="absolute -top-[8cqw] -right-[8cqw] w-[28cqw] h-[28cqw] rounded-full bg-white/5" />
          <div className="absolute -bottom-[5cqw] -right-[3cqw] w-[18cqw] h-[18cqw] rounded-full bg-white/5" />

          <div className="relative z-10 flex justify-between items-center">
            {/* Logo + Entreprise */}
            <div className="flex items-center gap-[2.5cqw]">
              {companyInfo.logo ? (
                <img
                  src={companyInfo.logo}
                  alt="Logo"
                  className="object-contain shrink-0 rounded-[1.5cqw]"
                  style={{ width: `${(companyInfo.logoWidth || 18) * 0.53}cqw`, height: `${(companyInfo.logoHeight || 18) * 0.53}cqw` }}
                />
              ) : (
                <div className="w-[8cqw] h-[8cqw] bg-white/20 rounded-[2cqw] flex items-center justify-center font-black text-white text-[3.5cqw] shrink-0 border border-white/20">
                  {companyInfo.name.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="space-y-[0.4cqw]">
                <p className="font-black text-[2.4cqw] text-white leading-tight tracking-tight">
                  {companyInfo.name}
                </p>
                <p className="text-[1.4cqw] text-white/60 font-medium leading-relaxed">
                  {companyInfo.address}
                </p>
                <div className="flex items-center gap-[2cqw]">
                  <p className="text-[1.3cqw] text-white/70 font-semibold">{companyInfo.phone}</p>
                  <p className="text-[1.3cqw] text-accent font-semibold">{companyInfo.email}</p>
                </div>
              </div>
            </div>

            {/* Type de document */}
            <div className="text-right shrink-0">
              <p className="text-[1cqw] font-bold text-white/30 uppercase tracking-[0.4em] leading-none mb-[0.8cqw]">
                {docType === 'FACTURE' ? 'DOCUMENT' : 'DOCUMENT'}
              </p>
              <p className="font-black text-[3.5cqw] text-white leading-none tracking-tight">
                {docType === 'FACTURE' ? 'Facture' : 'Pro-Forma'}
              </p>
              <div className="mt-[1cqw] space-y-[0.3cqw]">
                {companyInfo.siret && <p className="text-[1.2cqw] text-white/40 font-medium">SIRET : {companyInfo.siret}</p>}
                {companyInfo.siren && <p className="text-[1.2cqw] text-white/40 font-medium">SIREN : {companyInfo.siren}</p>}
                {companyInfo.rcs   && <p className="text-[1.2cqw] text-white/40 font-medium">RCS : {companyInfo.rcs}</p>}
              </div>
            </div>
          </div>
        </div>

        {/* ── SECTION DESTINATAIRE & RÉFÉRENCES (ÉLÉGANTE ET ÉQUILIBRÉE) ─ */}
        <div className="relative shrink-0" style={{ paddingLeft: '8%', paddingRight: '8%', paddingTop: '2.6cqw', paddingBottom: '2.2cqw' }}>
          <div className="bg-slate-50/70 border border-slate-200/90 rounded-[1.8cqw] p-[2.2cqw] grid grid-cols-12 gap-[2.5cqw] items-stretch shadow-2xs">
            {/* Colonne Gauche: Destinataire (7 cols) */}
            <div className="col-span-7 pr-[2.5cqw] border-r border-slate-200/80 flex flex-col justify-between space-y-[0.8cqw]">
              <div>
                <div className="flex items-center gap-[0.8cqw] mb-[0.6cqw]">
                  <span className="w-[1.5cqw] h-[1.5cqw] rounded-full bg-primary text-white flex items-center justify-center text-[0.85cqw] font-black">
                    ✓
                  </span>
                  <span className="text-[1.05cqw] font-black text-slate-400 uppercase tracking-[0.22em]">
                    {docType === 'FACTURE' ? 'Facturé à (Destinataire)' : 'Destinataire du Devis'}
                  </span>
                </div>
                
                <p className="text-[2.3cqw] font-black text-primary uppercase leading-tight tracking-tight">
                  {client.name || 'NOM DU CLIENT'}
                </p>
              </div>

              {/* Ligne coordonnées : Téléphone & Adresse */}
              <div className="flex flex-wrap items-center gap-x-[2cqw] gap-y-[0.4cqw] text-[1.25cqw] text-slate-600 font-medium">
                {client.phone && (
                  <span className="flex items-center gap-[0.5cqw]">
                    <span className="text-slate-400 font-bold text-[1cqw] uppercase tracking-wider">Tél:</span>
                    <strong className="text-slate-800 font-bold font-mono">{client.phone}</strong>
                  </span>
                )}
                {client.address && (
                  <span className="flex items-center gap-[0.5cqw]">
                    <span className="text-slate-400 font-bold text-[1cqw] uppercase tracking-wider">Lieu:</span>
                    <span className="text-slate-700 font-medium">{client.address}</span>
                  </span>
                )}
                {!client.phone && !client.address && (
                  <span className="text-[1.1cqw] text-slate-400 italic">
                    Coordonnées du client à renseigner
                  </span>
                )}
              </div>

              {/* Ligne informative comblant l'espace inférieur */}
              <div className="pt-[0.7cqw] border-t border-slate-200/60 flex items-center justify-between text-[1cqw]">
                <span className="text-slate-400 font-medium flex items-center gap-[0.5cqw]">
                  <span>{docType === 'FACTURE' ? 'Facture officielle émise' : 'Offre commerciale personnalisée'}</span>
                  <span className="text-slate-300">·</span>
                  <strong className="text-primary font-bold">{getBusinessTypeLabel(businessType)}</strong>
                </span>
                <span className="font-mono text-slate-400 font-semibold uppercase">
                  Réf: {client.name ? client.name.trim().substring(0, 3).toUpperCase() : 'CLT'}
                </span>
              </div>
            </div>

            {/* Colonne Droite: Références du Document (5 cols) */}
            <div className="col-span-5 flex flex-col justify-between space-y-[0.7cqw]">
              <div className="flex items-center justify-between pb-[0.6cqw] border-b border-slate-200/70">
                <span className="text-[1.05cqw] font-black text-slate-400 uppercase tracking-wider">
                  N° Document
                </span>
                <span className="font-mono font-black text-[1.4cqw] text-primary bg-white px-[1.2cqw] py-[0.25cqw] rounded-[0.6cqw] border border-slate-200 shadow-2xs">
                  #{proformaNumber}
                </span>
              </div>

              <div className="flex items-center justify-between pb-[0.6cqw] border-b border-slate-200/70">
                <span className="text-[1.05cqw] font-black text-slate-400 uppercase tracking-wider">
                  Date d'émission
                </span>
                <span className="text-[1.25cqw] font-bold text-slate-700 font-mono">
                  {format(new Date(proformaDate), 'dd/MM/yyyy')}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[1.05cqw] font-black text-slate-400 uppercase tracking-wider">
                  {docType === 'FACTURE' ? 'Échéance' : 'Validité de l\'offre'}
                </span>
                <span className="text-[1.1cqw] font-black text-emerald-700 bg-emerald-50 px-[1.2cqw] py-[0.25cqw] rounded-[0.6cqw] border border-emerald-200">
                  {docType === 'FACTURE' ? 'À réception' : '30 jours'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ── TABLEAU DES LIGNES ─────────────────────────────────────── */}
        <div className="relative z-10 flex-1 overflow-hidden" style={{ paddingLeft: '8%', paddingRight: '8%' }}>
          <table className="w-full border-collapse text-[1.6cqw]">
            <thead>
              {businessType === 'WEB' ? (
                <tr>
                  <th className="bg-primary text-white py-[1.6cqw] px-[2cqw] font-bold text-left uppercase tracking-wider text-[1.1cqw] rounded-l-[1cqw]">
                    Prestations & Livrables
                  </th>
                  <th className="bg-primary text-white py-[1.6cqw] px-[2.5cqw] font-bold text-right w-[24cqw] uppercase tracking-wider text-[1.1cqw] rounded-r-[1cqw]">
                    Montant
                  </th>
                </tr>
              ) : (
                <tr>
                  <th className="bg-primary text-white py-[1.6cqw] px-[2cqw] font-bold text-left uppercase tracking-wider text-[1.1cqw] rounded-l-[1cqw]">
                    Description
                  </th>
                  <th className="bg-primary text-white py-[1.6cqw] px-[1.2cqw] font-bold text-center w-[9cqw] uppercase tracking-wider text-[1.1cqw]">
                    Qté
                  </th>
                  <th className="bg-primary text-white py-[1.6cqw] px-[2cqw] font-bold text-right w-[15cqw] uppercase tracking-wider text-[1.1cqw]">
                    Prix unit.
                  </th>
                  <th className="bg-primary text-white py-[1.6cqw] px-[2cqw] font-bold text-right w-[15cqw] uppercase tracking-wider text-[1.1cqw] rounded-r-[1cqw]">
                    Total
                  </th>
                </tr>
              )}
            </thead>
            <tbody>
              {items.length === 0 ? (
                <>
                  <tr className="border-b border-slate-100">
                    <td colSpan={businessType === 'WEB' ? 2 : 4} className="py-[1.2cqw] px-[2cqw] text-center text-slate-300 italic text-[1.2cqw]">
                      {businessType === 'WEB' ? 'Aucune prestation web ajoutée' : 'Aucune prestation ajoutée'}
                    </td>
                  </tr>
                  {Array.from({ length: 5 }).map((_, idx) => (
                    <tr key={`empty-${idx}`} className="border-b border-slate-100 last:border-0">
                      <td colSpan={businessType === 'WEB' ? 2 : 4} className="py-[1.2cqw] px-[2cqw]">&nbsp;</td>
                    </tr>
                  ))}
                </>
              ) : (
                <>
                  {items.map((item, i) => (
                    <tr key={item.id || i} className="border-b border-slate-100 last:border-0 even:bg-slate-50/40">
                      <td className="py-[1.2cqw] px-[2cqw] text-slate-700 font-medium">
                        {item.description || 'Sans description'}
                      </td>
                      {businessType !== 'WEB' && (
                        <>
                          <td className="py-[1.2cqw] px-[1.2cqw] text-center text-primary font-mono font-bold">
                            {item.quantity}
                          </td>
                          <td className="py-[1.2cqw] px-[2cqw] text-right text-slate-400 font-mono font-semibold whitespace-nowrap tabular-nums">
                            {item.unitPrice.toLocaleString('fr-FR').replace(/[\u202f\u00a0\s]/g, ' ')} F
                          </td>
                        </>
                      )}
                      <td className="py-[1.2cqw] px-[2.5cqw] text-right font-mono font-black text-primary whitespace-nowrap tabular-nums">
                        {(item.quantity * item.unitPrice).toLocaleString('fr-FR').replace(/[\u202f\u00a0\s]/g, ' ')} F
                      </td>
                    </tr>
                  ))}
                  {Array.from({ length: Math.max(0, 6 - items.length) }).map((_, idx) => (
                    <tr key={`empty-${idx}`} className="border-b border-slate-100 last:border-0">
                      <td colSpan={businessType === 'WEB' ? 2 : 4} className="py-[1.2cqw] px-[2cqw]">&nbsp;</td>
                    </tr>
                  ))}
                </>
              )}
            </tbody>
          </table>
        </div>

        {/* ── TOTAUX ─────────────────────────────────────────────────── */}
        <div className="relative z-10 mt-[1.5cqw] shrink-0" style={{ paddingLeft: '8%', paddingRight: '8%' }}>
          <div className="flex justify-end">
            <div className="w-[48cqw]">
              {/* Sous-total */}
              <div className="flex justify-between py-[0.8cqw] border-b border-slate-100">
                <span className="text-[1.3cqw] text-slate-400 font-semibold uppercase tracking-wider">Sous-total</span>
                <span className="text-[1.3cqw] text-slate-600 font-mono font-bold">{subtotal.toLocaleString()} F CFA</span>
              </div>

              {/* Remise */}
              {discountPercent > 0 && (
                <div className="flex justify-between py-[0.8cqw] border-b border-slate-100">
                  <span className="text-[1.3cqw] text-destructive font-semibold uppercase tracking-wider">
                    Remise ({discountPercent}%)
                  </span>
                  <span className="text-[1.3cqw] text-destructive font-mono font-bold">−{discountAmount.toLocaleString()} F CFA</span>
                </div>
              )}

              {/* Total Net */}
              <div className="mt-[1cqw] bg-primary rounded-[1.5cqw] px-[2.5cqw] py-[1.5cqw] flex items-center justify-between shadow-xs">
                <span className="text-[1.2cqw] font-bold text-white/60 uppercase tracking-wider">Total Net</span>
                <span className="text-[2.1cqw] font-black text-white font-mono">{total.toLocaleString()} F CFA</span>
              </div>

              {/* Acompte (affiché uniquement sur les Devis Pro-forma) */}
              {docType === 'PROFORMA' && (
                <div className="mt-[0.8cqw] flex items-center justify-between px-[0.5cqw]">
                  <span className="text-[1.1cqw] text-slate-400 font-semibold uppercase tracking-wider">Acompte {acompteRate}%</span>
                  <span className="text-[1.4cqw] font-black text-accent">{acompte.toLocaleString()} F CFA</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── SOMME EN LETTRES ───────────────────────────────────────── */}
        <div className="relative z-10 mt-[1.5cqw] shrink-0" style={{ paddingLeft: '8%', paddingRight: '8%' }}>
          <div className="border-l-[0.4cqw] border-accent pl-[1.5cqw] py-[0.5cqw]">
            <p className="text-[1.2cqw] italic text-slate-400 font-medium leading-relaxed">
              Arrêtée la présente {docType === 'FACTURE' ? 'facture' : 'facture pro-forma'} à la somme de :{' '}
              <span className="font-black text-primary not-italic uppercase">
                {convertNumberToWords(Math.round(total))} FRANCS CFA
              </span>
            </p>
          </div>
        </div>

        {/* ── CONDITIONS GÉNÉRALES ───────────────────────────────────── */}
        <div className="relative z-10 mt-[1.5cqw] shrink-0" style={{ paddingLeft: '8%', paddingRight: '8%' }}>
          <div className="rounded-[1.5cqw] overflow-hidden border border-slate-100">
            <div className="bg-slate-50 px-[2cqw] py-[0.9cqw] flex items-center gap-[1cqw]">
              <div className="w-[3cqw] h-[0.2cqw] bg-primary rounded-full" />
              <p className="text-[1.1cqw] font-black text-primary uppercase tracking-[0.2em]">{conditionsTitle}</p>
            </div>
            <div className="px-[2cqw] py-[1.2cqw] grid grid-cols-2 gap-x-[2.5cqw] gap-y-[0.6cqw] bg-white">
              {conditions.map((c, i) => (
                <div key={i} className="flex items-start gap-[0.7cqw]">
                  <div className="w-[0.3cqw] h-[1.5cqw] bg-accent/60 rounded-full mt-[0.3cqw] shrink-0" />
                  <p className="text-[1.1cqw] text-slate-500 font-medium leading-snug">
                    <span className="text-primary font-black">{c.bold}</span> {c.rest}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── SIGNATURE + CACHET (sous les conditions) ───────────────── */}
        {(companyInfo.stamp || companyInfo.signature) && (
          <div className="relative z-10 mt-[2.5cqw] flex items-center justify-center gap-[3cqw] shrink-0" style={{ paddingLeft: '8%', paddingRight: '8%' }}>
            {companyInfo.stamp && (
              <img src={companyInfo.stamp} alt="Cachet" className="object-contain mix-blend-multiply opacity-80"
                style={{ height: `${(companyInfo.stampHeight || 25) * 0.45}cqw` }} />
            )}
            {companyInfo.signature && (
              <img src={companyInfo.signature} alt="Signature" className="object-contain mix-blend-multiply"
                style={{ height: `${(companyInfo.signatureHeight || 25) * 0.45}cqw` }} />
            )}
          </div>
        )}

        {/* ── FOOTER ─────────────────────────────────────────────────── */}
        <div className="relative z-10 mt-auto pt-[2cqw] shrink-0">
          {/* Ligne séparatrice */}
          <div className="w-full h-[0.12cqw] bg-slate-200" />

          <div className="flex items-end justify-between py-[1.5cqw]" style={{ paddingLeft: '8%', paddingRight: '8%' }}>
            {/* Services */}
            <div className="flex-1">
              {companyInfo.services && (
                <>
                  <p className="text-[1cqw] font-black text-slate-300 uppercase tracking-widest mb-[0.3cqw]">Services</p>
                  <p className="text-[1.2cqw] font-bold text-primary leading-snug">
                    {companyInfo.services.split('\n').filter(Boolean).join(' · ')}
                  </p>
                </>
              )}
            </div>

            {/* Coordonnées */}
            <div className="flex flex-col items-end gap-[0.2cqw]">
              {companyInfo.phone && <p className="text-[1.1cqw] text-slate-400 font-semibold">{companyInfo.phone}</p>}
              {companyInfo.email && <p className="text-[1.1cqw] text-accent font-semibold">{companyInfo.email}</p>}
            </div>
          </div>

          {/* Bande navy basse */}
          <div className="w-full h-[2cqw] bg-primary" />
        </div>

      </div>
    </section>
  );
}
