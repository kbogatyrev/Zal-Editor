
export interface IInflection {
    seqNum: number;
    inflectionId: number;
    inflectionIndex: string;
    accentType1: string;
    accentType2: string;
    aspectPair: string;
    altAspectPair: string;
    commonDeviations: string[];
    fleetingVowel: boolean | undefined;
}

export interface ILexeme {
    seqNum: number
    lexemeId: number;
    sourceForm: string;
    homonyms: string[];
    headwordComment: string;
    headwordVariant: string;
    headwordVariantComment: string;
    lexComment: string;
    mainSymbol: string;
    inflectionSymbol: string;
    partOfSpeech: string;
    isTransitive: boolean;
//    spryazhSm
    spryazhSmRef: string
    section: number;
    inflections: IInflection[];
    contexts: string;
    isPluralOf: boolean;
    pluralOf: string;
    restrictedContexts: string;
    isTwoGenderNumeral: boolean | undefined;
    lexTrailingComment: string;
}

export interface IInflectionDTO {
    inflectionId: number;
    inflectionIndex: string;
    accentType1: string;
    accentType2: string;
    aspectPair: string;
    altAspectPair: string;
    commonDeviations: string[];
    fleetingVowel: boolean | undefined;
}

export interface ILexemeDTO {
    lexemeId: number;
    sourceForm: string;
    headwordComment: string;
    headwordVariant: string;
    headwordVariantComment: string;
    lexComment: string;
    lexTrailingComment: string;
    mainSymbol: string;
    inflectionSymbol: string;
    isPluralOf: boolean;
    pluralOf: string;
    partOfSpeech: string;
    isTransitive: boolean;
    section: number;
    restrictedContexts: string;
    contexts: string;
    spryazhSmRef: string;
    homonyms?: Record<string, string>;     // object, flattened with Object.values()
    inflections?: IInflectionDTO[];
}

export interface IWordFormDTO {
    wordForm: string;
    subParadigm: string;
    case?: string;
    number?: string;
    gender?: string;
    animacy?: string;
    gramHash?: string;
    status?: string;            // 'Assumed' | ...
    isIrregular?: boolean;
    isDifficult?: boolean;
}

export interface IFormsResponseDTO {
    wordForms: IWordFormDTO[];
}

export interface INounTableEntry
{
    number: string;
    case: string;
    form: string;
    isIrregular: string;
    isDifficult: boolean;
    isAssumed: boolean;
}

export interface INounTable {
    [inflectionId: number]: INounTableEntry[][];
}

export interface ITwoGenderNumTableEntry
{
    gender: string;
    case: string;
    form: string;
    isIrregular: string;
    isDifficult: boolean;
    isAssumed: boolean;
}

export interface ITwoGenderNumTable {
    [inflectionId: number]: ITwoGenderNumTableEntry[][];
}

export interface INumTableEntry
{
    case: string;
    animacy: string;
    form: string;
    isIrregular: string;
    isDifficult: boolean;
    isAssumed: boolean;
}

export interface INumTable {
    [inflectionId: number]: INumTableEntry[][];
}

export interface ILastNameTableEntry
{
    number: string;
    case: string;
    gender: string;
    form: string;
    isIrregular: string;
    isDifficult: boolean;
    isAssumed: boolean;
}

export interface ILastNameTable {
    [inflectionId: number]: ILastNameTableEntry[][];
}

export interface IAdjLongTableEntry
{
    case: string;
    gender?: string;
    number?: string;
    animacy?: string;
    form: string;
    gramHash: string;
    isIrregular: string;
    isDifficult: boolean;
    isAssumed: boolean;
}

export interface IAdjLongTable {
    [inflectionId: number]: IAdjLongTableEntry[][];
}

export interface IAdjShortTableEntry
{
    gender?: string;
    number?: string;
    form: string;
    gramHash: string;
    isIrregular: string;
    isDifficult: boolean;
    isAssumed: boolean;
}

export interface IAdjShortTable {
    [inflectionId: number]: IAdjShortTableEntry[][];
}

export interface IComparativesEntry
{
    form: string;
    isIrregular: string;
    isDifficult: boolean;
    isAssumed: boolean;
}

export interface IComparatives {
    [inflectionId: number]: IComparativesEntry;
}

export interface IPresentTenseTableEntry
{
    number: string;
    person: string;
    form: string;
    gramHash: string;
    isIrregular: string;
    isDifficult: boolean;
    isAssumed: boolean;
}

export interface IPresentTenseTable {
    [inflectionId: number]: IPresentTenseTableEntry[][];
}

export interface IPastTenseTableEntry
{
    number?: string;
    gender?: string;
    form: string;
    gramHash: string;
    isIrregular: string;
    isDifficult: boolean;
    isAssumed: boolean;
}

export interface IPastTenseTable {
    [inflectionId: number]: IPastTenseTableEntry[][];
}

export interface IImperativeTableEntry
{
    number: string;
    form: string;
    isIrregular: string;
    isDifficult: boolean;
    isAssumed: boolean;
}

export interface IImperativeTable {
    [inflectionId: number]: IImperativeTableEntry[][];
}

export interface IBaseParticiplesTableEntry
{
    subParadigm: string;
    form: string;
    isIrregular: string;
    isDifficult: boolean;
    isAssumed: boolean;
}

export interface IBaseParticiplesTable {
    [inflectionId: number]: IBaseParticiplesTableEntry;
}

export interface IParticipleTableEntry {
    gender: string;
    number: string;
    case: string;
    form: string;
    isIrregular: string;
    isDifficult: boolean;
    isAssumed: boolean;
}

export interface IParticipleTable {
    [inflectionId: number]: IParticipleTableEntry[];
}
