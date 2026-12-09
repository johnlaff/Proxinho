/**
 * O passo da impressão (ADR 0053): o acabamento do PDF (papel, uso, redução para o sleeve,
 * qualidade e as fontes das cartas) e os dois arquivos, o PDF e as imagens para gráfica. Abre
 * pelo "Alterar acabamento" da barra de impressão e pelo passo "Impressão" do topo.
 */
import { Download, Images, X } from "lucide-react";
import { useEffect, useRef } from "react";
import type { Settings } from "../app/finish";
import type { StoredFonts } from "../app/userFonts";
import { FontPicker } from "./FontPicker";

export function FinishDialog({
  open,
  onClose,
  settings,
  onSettings,
  fonts,
  onFonts,
  onDownload,
  disabled,
  pdfLabel,
}: {
  open: boolean;
  onClose: () => void;
  settings: Settings;
  onSettings: (update: (s: Settings) => Settings) => void;
  fonts: StoredFonts | null;
  onFonts: (fonts: StoredFonts | null) => void;
  /** gera o arquivo; a janela fecha e o andamento fica na barra de impressão */
  onDownload: (kind: "pdf" | "imagens") => void;
  disabled: boolean;
  /** "Baixar PDF · 2 folhas" */
  pdfLabel: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="sheet-dialog"
      aria-labelledby="acabamento-titulo"
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      {open && (
        <div className="sheet-dialog-inner">
          <header className="dialog-head">
            <div>
              <p className="eyebrow">Passo 3 de 3</p>
              <h2 id="acabamento-titulo" className="dialog-title">
                Impressão
              </h2>
            </div>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar">
              <X size={20} aria-hidden="true" />
            </button>
          </header>

          <div className="dialog-scroll">
            <fieldset className="finish">
              <legend className="sr-only">Acabamento</legend>
              <Segmented
                label="Papel"
                value={settings.paper}
                options={[
                  ["a4", "A4"],
                  ["letter", "Carta (EUA)"],
                ]}
                onChange={(paper) => onSettings((s) => ({ ...s, paper }))}
              />
              <Segmented
                label="Uso"
                value={settings.mode}
                options={[
                  ["sleeve", "Dentro do sleeve"],
                  ["full", "Carta inteira"],
                ]}
                onChange={(mode) => onSettings((s) => ({ ...s, mode }))}
                hint={
                  settings.mode === "sleeve"
                    ? "Sem sangria: corte na marca e ponha dentro do sleeve, sobre a carta original."
                    : "Com sangria de 1 a 2 mm para cortar sem filete branco. Use para colar sobre um papel mais grosso."
                }
              />
              {settings.mode === "sleeve" && (
                <label className="check">
                  <input
                    type="checkbox"
                    checked={settings.shrink}
                    onChange={(e) => onSettings((s) => ({ ...s, shrink: e.target.checked }))}
                  />
                  <span>Reduzir 0,5 mm para entrar fácil no sleeve</span>
                </label>
              )}
              <Segmented
                label="Qualidade"
                value={settings.quality}
                options={[
                  ["padrao", "Padrão (300 dpi)"],
                  ["alta", "Alta (480 dpi)"],
                ]}
                onChange={(quality) => onSettings((s) => ({ ...s, quality }))}
                hint={
                  settings.quality === "alta"
                    ? "Arquivo cerca de 2,5 vezes maior e mais lento para montar."
                    : "Ideal para impressora caseira e copiadora."
                }
              />
              <FontPicker stored={fonts} onChange={onFonts} />
            </fieldset>
          </div>

          <footer className="dialog-foot">
            <div className="dialog-file">
              <button type="button" className="btn btn--primary btn--wide" onClick={() => onDownload("pdf")} disabled={disabled}>
                <Download size={19} aria-hidden="true" />
                {pdfLabel}
              </button>
              <p className="hint">Tudo é montado no seu navegador. Na impressão, escolha “Tamanho real” ou 100%.</p>
            </div>
            <div className="dialog-file">
              <button type="button" className="btn btn--soft btn--wide" onClick={() => onDownload("imagens")} disabled={disabled}>
                <Images size={18} aria-hidden="true" />
                Imagens para gráfica (ZIP)
              </button>
              <p className="hint">
                Para uma gráfica como a MakePlayingCards: cada carta numa imagem com 3 mm de sangria e o pedido pronto para o MPC Autofill.
              </p>
            </div>
          </footer>
        </div>
      )}
    </dialog>
  );
}

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  hint,
}: {
  label: string;
  value: T;
  options: [T, string][];
  onChange: (v: T) => void;
  hint?: string;
}) {
  return (
    <div className="seg">
      <span className="field-label" id={`seg-${label}`}>
        {label}
      </span>
      <div className="seg-track" role="radiogroup" aria-labelledby={`seg-${label}`}>
        {options.map(([v, text]) => (
          <label key={v} className="seg-opt" data-checked={v === value}>
            <input type="radio" name={`seg-${label}`} value={v} checked={v === value} onChange={() => onChange(v)} />
            <span>{text}</span>
          </label>
        ))}
      </div>
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
}
