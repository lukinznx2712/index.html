export function formatMoney(value) { return new Intl.NumberFormat('pt-BR', {style:'currency',currency:'BRL'}).format(value); }
export function moneyFromDigits(value) { const digits=String(value).replace(/\D/g,'').replace(/^0+(?=\d)/,'').slice(0,11); return digits ? Number(digits)/100 : null; }
