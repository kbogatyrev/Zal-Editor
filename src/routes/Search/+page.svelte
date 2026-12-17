<script lang="ts">


    import { fetchLexemes, fetchForms } from '$lib/api/config';
    import type { ILexemeDTO, IFormsResponseDTO } from '$lib/types';
    import { slide } from 'svelte/transition';
    import { searchRequest } from '$lib/stores.svelte';
    import { animacyToHash, caseToDisplay, numberToDisplay, genderToHash, genderToHash2, lastNameGenderToDisplay, displayToHash } from "$lib/constants";
    import { subParadigmToHash } from "$lib/constants";
    import { presentTenseToPerson } from "$lib/constants";
    import { triangle, largeAsterisk } from "$lib/constants";

    import Modal from './Modal.svelte';

// Props
    import type {
        INounTable, INounTableEntry,
        ITwoGenderNumTable, ITwoGenderNumTableEntry,
        INumTable, INumTableEntry,
        IAdjLongTable, IAdjLongTableEntry,
        IAdjShortTable, IAdjShortTableEntry,
        IComparativesEntry, IComparatives,
        IPresentTenseTableEntry, IPresentTenseTable,
        ILexeme, IInflection, IBaseParticiplesTable,
        ILastNameTable, IPastTenseTable, IImperativeTable
    } from "$lib/types";

    function preventDefault(fn: Function) {
        return (e: Event) => {
            e.preventDefault();
            fn();
        };
    }

    let btnText: string = 'Искать';
    let showModal = $state(false);
    let modalTitle = $state('');
    let modalText = $state('');
    let inputValue: string = $state('');
    let lexemeDescr: ILexemeDTO[] = [];
    let lexemes = $state<ILexeme[]>([]);
    let nounTable: INounTable = $state({});
    let twoGenderNumTable: ITwoGenderNumTable = $state({});
    let numTable: INumTable = $state({});
    let lastNameTable: ILastNameTable = $state({});
    let adjLongTable: IAdjLongTable = $state({});
    let adjShortTable: IAdjShortTable = $state({});
    let comparatives: IComparatives = $state({});
    let presentTenseTable: IPresentTenseTable = $state({});
    let pastTenseTable: IPastTenseTable = $state({});
    let imperativeTable: IImperativeTable = $state({});
    let partPresActLongTable: IAdjLongTable = $state({});
    let adverbialPresent: IBaseParticiplesTable = $state({});
    let partPresActBase: IBaseParticiplesTable = $state({});
    let partPresPassBase: IBaseParticiplesTable = $state({});
    let partPresPassLongTable: IAdjLongTable = $state({});
    let partPresPassShortTable: IAdjShortTable = $state({});
    let partPastActBase: IBaseParticiplesTable = $state({});
    let partPastActLongTable: IAdjLongTable = $state({});
    let partPastPassBase: IBaseParticiplesTable = $state({});
    let partPastPassLongTable: IAdjLongTable = $state({});
    let partPastPassShortTable: IAdjShortTable = $state({});
    let adverbialPast: IBaseParticiplesTable = $state({});

    let showLongPresAct: boolean = $state(false);
    let expandPresPass: boolean = $state(false);
    let showLongPastAct: boolean = $state(false);
    let showLongPastPass: boolean = $state(false);

    let mapInflectionToLexeme = new Map<number, ILexeme>();

    function getNounTableTemplate()
    {
        const declRowTemplate = { form: '', isIrregular: '', isDifficult: false, isAssumed: false };
        let table = [];
        for (let caseName of ['И', 'В', 'Р', 'Д', 'П', 'Т', 'Р2', 'П2']) {
            let row = [];
            for (let number of ['ед.', 'мн.']) {
                row.push({...declRowTemplate, number: number, case: caseName});
            }
            table.push(row);
        }
        return table;
    }

    function getTwoGenderNumeralsTemplate() {
        const rowTemplate = { form: '', isIrregular: '', isDifficult: false, isAssumed: false };
        let table = [];
        for (let caseName of ['И', 'В (одуш.)', 'В (неод.)', 'Р', 'Д', 'П', 'Т']) {
            let animacy = caseName === 'В (одуш.)' ? 'одуш.' : (caseName === 'В (неод.)' ? 'неод.' : '');
            let row = [];
            for (let col of ['м, с', 'ж']) {
                row.push({...rowTemplate, gender: col, case: caseName, animacy: animacy});
            }
            table.push(row);
        }
        return table;
    }

    function getNumeralsTemplate() {
        const rowTemplate = { form: '', isIrregular: '', isDifficult: false, isAssumed: false };
        let table = [];
        for (let caseName of ['И', 'В (одуш.)', 'В (неод.)', 'Р', 'Д', 'П', 'Т']) {
            let animacy = caseName === 'В (одуш.)' ? 'одуш.' : (caseName === 'В (неод.)' ? 'неод.' : '');
            table.push([{
                ...rowTemplate,
                case: caseName,
                animacy: animacy
            }]);
        }
        return table;
    }

    function getLastNameTableTemplate()
    {
        const rowTemplate = { form: '', isIrregular: '', isDifficult: false, isAssumed: false };
        let table = [];
        for (let caseName of ['И', 'В', 'Р', 'Д', 'П', 'Т']) {
            let row = [];
            for (let col of ['м', 'ж', 'мн.']) {
                if (col === 'мн.') {
                    row.push({...rowTemplate, number: 'мн.', gender: '', case: caseName});
                }
                else {
                    row.push({...rowTemplate, number: 'ед.', gender: col, case: caseName});
                }
            }
            table.push(row);
        }
        return table;
    }

    function assembleGramHash(subParadigm:string, gender: string, number: string, caseName: string)
    {
        let hash = subParadigmToHash.get(subParadigm) + '_';

        if (['LongAdj', 'PronounAdj', 'NumeralAdj', 'PartPresAct', 'PartPastAct', 'PartPresPassLong', 'PartPastPassLong'].includes(subParadigm)) {
            if (gender !== '') {
                hash += displayToHash.get(gender) + '_';
            }
            hash += displayToHash.get(number) + '_' + displayToHash.get(caseName);
            if(number === 'мн.' || gender === 'м') {
                if (caseName === 'В (одуш.)') {
                    hash += '_Anim';
                }
                if (caseName === 'В (неод.)') {
                    hash += '_Inanim';
                }
            }
        }

        if (['ShortAdj', 'PartPresPassShort', 'PartPastPassShort'].includes(subParadigm))
        {
            if (gender !== '') {
                hash += displayToHash.get(gender);
            }
            else {
                hash += displayToHash.get(number);
            }
        }

        return hash;
    }

    function getAdjLongTableTemplate(subParadigm: string, animacyRelevant: boolean = false)
    {
        const declRowTemplate = { form: '', isIrregular: '', isDifficult: false, isAssumed: false };

        let table = [];
        for (let rowLabel of ['И', 'В (одуш.)', 'В (неод.)', 'Р', 'Д', 'П', 'Т']) {
            let row = [];
            for (let colLabel of ['м', 'ж', 'с', 'мн.']) {
                if (colLabel === 'мн.') {
                    const gramHash = assembleGramHash(subParadigm, '', colLabel, rowLabel);
                    row.push({...declRowTemplate, case: rowLabel, gramHash});
                }
                else {
                    const gramHash = assembleGramHash(subParadigm, colLabel, 'ед.', rowLabel);
                    row.push({...declRowTemplate,  case: rowLabel, gramHash});
                }
            }
            table.push(row);
        }
        return table;
    }

    function getAdjShortTableTemplate(subParadigm:string)
    {
        const rowTemplate = { form: '', isIrregular: '', isDifficult: false, isAssumed: false };

        let table = [];
        let row = [];
        for (let col of ['м', 'ж', 'с', 'мн.']) {
            if (col === 'мн.') {
                const gramHash = assembleGramHash(subParadigm, '', col, '');
                row.push({...rowTemplate, subParadigm, gramHash});
            }
            else{
                const gramHash = assembleGramHash(subParadigm, col, '', '');
                row.push({...rowTemplate, subParadigm, gramHash});
            }
        }
        table.push(row);

//        console.log ('ShortAdj template', table);

        return table;
    }

    function getComparativesTableTemplate()
    {
        return { form: '', isIrregular: '', isDifficult: false, isAssumed: false };
    }

    function getPresentTenseTableTemplate()
    {
        const rowTemplate = { form: '', isIrregular: '', isDifficult: false, isAssumed: false };
        let table = [];
        for (let personName of ['1', '2', '3']) {
            let row = [];
            for (let numberName of ['ед.', 'мн.']) {
                let gramHash = 'Pres_' + displayToHash.get(numberName) + '_' + personName;
                row.push({...rowTemplate, number: numberName, person: personName, gramHash});
            }
            table.push(row);
        }
//        console.log ('Present tense template', table);
        return table;
    }

    function getPastTenseTableTemplate()
    {
        const rowTemplate = { form: '', isIrregular: '', isDifficult: false, isAssumed: false };

        let table = [];
        let row = [];
        for (let col of ['м', 'ж', 'с', 'мн.']) {
            if (col === 'мн.') {
                let gramHash = 'Past_Pl';
                row.push({...rowTemplate, subParadigm: 'PastTense', gender: '', gramHash});
            }
            else{
                let gramHash = 'Past_' + displayToHash.get(col);
                row.push({...rowTemplate, subParadigm: 'PastTense', gender: col, number: 'ед.', gramHash});
            }
        }
        table.push(row);

//        console.log ('Past tense template', table);

        return table;
    }

    function getImperativeTableTemplate()
    {
        const rowTemplate = { form: '', isIrregular: '', isDifficult: false, isAssumed: false };

        let table = [];
        let row = [];
        for (const col of ['ед.', 'мн.']) {
            row.push({...rowTemplate, subParadigm: 'Imperative', number: col});
        }
        table.push(row);
        return table;
    }

    function getBaseParticiplesTableTemplate(subParadigm: string)
    {
        const gramHash = subParadigmToHash.get(subParadigm) + '_M_Sg_N';
        const rowTemplate = { subParadigm: subParadigm, form: '', isIrregular: '', isDifficult: false, isAssumed: false, gramHash };
        return {...rowTemplate};
    }

    function handleNounForms(inflectionId: number, jsonForms: Array<any>)
    {
        const locative = jsonForms.find(entry => entry.case === "Locative");
        if ( locative)
        {
//            locative['wordForm'] = locative['wordForm']+= '_NAX';
        }
        nounTable[inflectionId] = getNounTableTemplate();
        for (const [,form] of jsonForms.entries()) {
            let formCase: string = caseToDisplay.get(form['case']) || '';
            let formNumber: string = numberToDisplay.get(form['number']) || '';
            let isIrregular: boolean = form['isIrregular'] !== undefined && form['isIrregular'];
            let isDifficult: boolean = form['isDifficult'] !== undefined && form['isDifficult'];
            let isAssumed: boolean = form['status'] === 'Assumed';
            if (formCase !== '' && (formNumber === 'ед.' || formNumber === 'мн.')) {
                let findCell = nounTable[inflectionId].flat().find(item => item.case === formCase && item.number === formNumber);
                if (findCell) {
                    findCell.form = form['wordForm'];
                    if (isIrregular) {
                        findCell.isIrregular = triangle;
                    }
                    if (isDifficult) {
                        findCell.isDifficult = true;
                    }
                    if (isAssumed) {
                        findCell.isAssumed = true;
//                        findCell.form = supQuestionMark + form['wordForm'];
//                        console.log('*** Assumed form', findCell.form);
                    }
                } else {
                    console.log('*** Noun entry not found');
                }
            }
        }
//        console.log (nounTable);
    }

    const getNounFormClass = (item: { form: string; isDifficult: boolean }) =>  {
        if (!item.form) return "col-form col-missing-form";
        if (item.isDifficult) return "col-difficult-form";
        return "col-form";
    };

    function handleTwoGenderNumerals(inflectionId: number, jsonForms: Array<any>)
    {
        twoGenderNumTable[inflectionId] = getTwoGenderNumeralsTemplate();
        for (const [,form] of jsonForms.entries()) {
            let formCase: string = caseToDisplay.get(form['case']) || '';
            let formGender: string = genderToHash2.get(form['gender']) || '';
            let formAnimacy: string = form['animacy'] || '';

            // Check gramHash for animacy if not in animacy field
            if (!formAnimacy && form['gramHash']) {
                if (form['gramHash'].endsWith('_Anim')) {
                    formAnimacy = 'Animate';
                } else if (form['gramHash'].endsWith('_Inanim')) {
                    formAnimacy = 'Inanimate';
                }
            }

            let isIrregular: boolean = form['isIrregular'] !== undefined && form['isIrregular'];
            let isDifficult: boolean = form['isDifficult'] !== undefined && form['isDifficult'];
            let isAssumed: boolean = form['status'] === 'Assumed';

            if (formCase !== '' && (formGender === 'м, с' || formGender === 'ж')) {
                // For accusative case, handle animacy
                if (formCase === 'В') {
                    let cellsToFill = [];
                    if (formAnimacy === 'Animate') {
                        cellsToFill = [twoGenderNumTable[inflectionId].flat().find(item => item.case === 'В (одуш.)' && item.gender === formGender)];
                    } else if (formAnimacy === 'Inanimate') {
                        cellsToFill = [twoGenderNumTable[inflectionId].flat().find(item => item.case === 'В (неод.)' && item.gender === formGender)];
                    } else {
                        // No animacy specified - fill both cells with same form
                        cellsToFill = [
                            twoGenderNumTable[inflectionId].flat().find(item => item.case === 'В (одуш.)' && item.gender === formGender),
                            twoGenderNumTable[inflectionId].flat().find(item => item.case === 'В (неод.)' && item.gender === formGender)
                        ];
                    }

                    for (const findCell of cellsToFill) {
                        if (findCell) {
                            findCell.form = form['wordForm'];
                            if (isIrregular) {
                                findCell.isIrregular = triangle;
                            }
                            if (isDifficult) {
                                findCell.isDifficult = true;
                            }
                            if (isAssumed) {
                                findCell.isAssumed = true;
                            }
                        }
                    }
                } else {
                    // Non-accusative cases
                    let findCell = twoGenderNumTable[inflectionId].flat().find(item => item.case === formCase && item.gender === formGender);
                    if (findCell) {
                        findCell.form = form['wordForm'];
                        if (isIrregular) {
                            findCell.isIrregular = triangle;
                        }
                        if (isDifficult) {
                            findCell.isDifficult = true;
                        }
                        if (isAssumed) {
                            findCell.isAssumed = true;
                        }
                    } else {
                        console.log('*** Two-gender numeral entry not found');
                    }
                }
            }
        }
        console.log (twoGenderNumTable);
    }

    function handleNumerals(inflectionId: number, jsonForms: Array<any>) {
        numTable[inflectionId] = getNumeralsTemplate();
        for (const [,form] of jsonForms.entries()) {
            let formCase: string = caseToDisplay.get(form['case']) || '';
            let formAnimacy: string = form['animacy'] || '';
            let isIrregular: boolean = form['isIrregular'] !== undefined && form['isIrregular'];
            let isDifficult: boolean = form['isDifficult'] !== undefined && form['isDifficult'];
            let isAssumed: boolean = form['status'] === 'Assumed';

            // For accusative case
            if (formCase === 'В') {
                let cellsToFill = [];
                if (formAnimacy === 'Animate') {
                    cellsToFill = [numTable[inflectionId].flat().find(item => item.case === 'В (одуш.)')];
                } else if (formAnimacy === 'Inanimate') {
                    cellsToFill = [numTable[inflectionId].flat().find(item => item.case === 'В (неод.)')];
                } else {
                    // No animacy specified - fill both cells with same form
                    cellsToFill = [
                        numTable[inflectionId].flat().find(item => item.case === 'В (одуш.)'),
                        numTable[inflectionId].flat().find(item => item.case === 'В (неод.)')
                    ];
                }

                for (const findCell of cellsToFill) {
                    if (findCell) {
                        findCell.form = form['wordForm'];
                        if (isIrregular) {
                            findCell.isIrregular = triangle;
                        }
                        if (isDifficult) {
                            findCell.isDifficult = true;
                        }
                        if (isAssumed) {
                            findCell.isAssumed = true;
                        }
                    }
                }
            } else {
                // Non-accusative cases
                let findCell = numTable[inflectionId].flat().find(item => item.case === formCase);
                if (findCell) {
                    findCell.form = form['wordForm'];
                    if (isIrregular) {
                        findCell.isIrregular = triangle;
                    }
                    if (isDifficult) {
                        findCell.isDifficult = true;
                    }
                    if (isAssumed) {
                        findCell.isAssumed = true;
                    }
                } else {
                    console.log('*** Numeral entry not found');
                }
            }
        }
        console.log (numTable);
    }

    function handleLastNameForms(inflectionId: number, jsonForms: Array<any>)
    {
        lastNameTable[inflectionId] = getLastNameTableTemplate();
        for (const [,form] of jsonForms.entries()) {
            let formCase: string = caseToDisplay.get(form['case']) || '';
            let formNumber: string = numberToDisplay.get(form['number']) || '';
            let formGender = '';
            if (form['subParadigm'] === 'LastNameNounF') {
                formGender = 'ж';
            } else if (form['subParadigm'] === 'LastNameNoun') {
                if( formNumber === 'ед.' )
                {
                    formGender = 'м';
                } else {
                    formGender = '';
                }
            } else if (form['subParadigm'] === 'LastNameLongAdj' || form['subParadigm'] === 'LastNamePronAdj') {
                formGender = lastNameGenderToDisplay.get(form['gender']) || '';
            }

            let isIrregular: boolean = form['isIrregular'] !== undefined && form['isIrregular'];
            let isDifficult: boolean = form['isDifficult'] !== undefined && form['isDifficult'];
            let isAssumed: boolean = form['status'] === 'Assumed';
            let findCell = undefined;
            if (formCase !== '' && formNumber === 'ед.' && (formGender === 'м' || formGender === 'ж')) {
                findCell = lastNameTable[inflectionId].flat().find(item => item.case === formCase && item.gender === formGender);
            }
            else if (formCase !== '' && formNumber === 'мн.' ) {
                findCell = lastNameTable[inflectionId].flat().find(item => item.case === formCase && item.number === formNumber);
            }

            if (findCell) {
                findCell.form = form['wordForm'];
                if (isIrregular) {
                    findCell.isIrregular = triangle;
                }
                if (isDifficult) {
                    findCell.isDifficult = true;
                }
                if (isAssumed) {
                    findCell.isAssumed = true;
                }
            } else {
                console.log('*** Last name entry not found');
            }
        }
    }

    function handleLongForms(inflectionId: number, subParadigm: string, jsonForms: Array<any>)
    {
        let targetContainer: IAdjLongTable;
        switch (subParadigm) {
            case 'LongAdj':
            case 'PronounAdj':
            case 'NumeralAdj':
                targetContainer = adjLongTable;
                break;
            case 'PartPresAct':
                targetContainer = partPresActLongTable;
                break;
            case 'PartPresPassLong':
                targetContainer = partPresPassLongTable;
                break;
            case 'PartPastAct':
                targetContainer = partPastActLongTable;
                break;
            case 'PartPastPassLong':
                targetContainer = partPastPassLongTable;
                break;
            default:
                console.log('*** Unknown subParadigm: ', subParadigm);
                alert("Internal error.");
                return;
        }

        targetContainer[inflectionId] = getAdjLongTableTemplate(subParadigm);
        let table = targetContainer[inflectionId];
        for (const [,form] of jsonForms.entries()) {
            if (subParadigm !== form['subParadigm']) continue;
            let isIrregular: boolean = form['isIrregular'] !== undefined && form['isIrregular'];
            let isDifficult: boolean = form['isDifficult'] !== undefined && form['isDifficult'];
            let isAssumed: boolean = form['status'] === 'Assumed';
            let findCell = undefined;

            findCell = table.flat().find(item => item.gramHash === form['gramHash']);
            if (findCell) {
                findCell.form = form['wordForm'];
                if (isIrregular) {
                    findCell.isIrregular = triangle;
                }
                if (isDifficult) {
                    findCell.isDifficult = true;
                }
                if (isAssumed) {
                    findCell.isAssumed = true;
                }
            } else {
                console.log('*** Long form not found: ', form['gramHash']);
            }
        }
//        console.log ('==============================', table);
    }       //  handleLongForms

    function handleShortForms(inflectionId: number, subParadigm: string, jsonForms: Array<any>)
    {
        let targetContainer: IAdjShortTable;

        switch (subParadigm) {
            case 'ShortAdj':
                targetContainer = adjShortTable;
                break;
            case 'PartPresPassShort':
                targetContainer = partPresPassShortTable;
                break;
            case 'PartPastPassShort':
                targetContainer = partPastPassShortTable;
                break;
            default:
                console.log('*** Unknown subParadigm: ', subParadigm);
                alert("Internal error.");
                return;
        }

        targetContainer[inflectionId] = getAdjShortTableTemplate(subParadigm);
        let table = targetContainer[inflectionId];
        for (const [,form] of jsonForms.entries()) {
            if (subParadigm !== form['subParadigm']) continue;
            let isIrregular: boolean = form['isIrregular'] !== undefined && form['isIrregular'];
            let isDifficult: boolean = form['isDifficult'] !== undefined && form['isDifficult'];
            let isAssumed: boolean = form['status'] === 'Assumed';
            let findCell = undefined;
            findCell = table.flat().find(item => item.gramHash === form['gramHash']);
            if (findCell) {
                findCell.form = form['wordForm'];
                if (isIrregular) {
                    findCell.isIrregular = triangle;
                }
                if (isDifficult) {
                    findCell.isDifficult = true;
                }
                if (isAssumed) {
                    findCell.isAssumed = true;
                }
            } else {
                console.log('*** Short form ', form['gramHash'], ' not found');
            }
//            console.log(form);

        }
    }       //  handleShortForms

    function handleComparatives(inflectionId: number, jsonForms: Array<any>)
    {
        comparatives[inflectionId] = getComparativesTableTemplate();
        for (const [,form] of jsonForms.entries()) {
            let formSubParadigm: string = form['subParadigm'] || '';
            let isIrregular: boolean = form['isIrregular'] !== undefined && form['isIrregular'];
            let isDifficult: boolean = form['isDifficult'] !== undefined && form['isDifficult'];
            let isAssumed: boolean = form['status'] === 'Assumed';
            let entry = undefined;
            if (formSubParadigm === 'Comparative') {
                entry = comparatives[inflectionId];
                entry.form = form['wordForm'];
                entry.isIrregular = isIrregular ? triangle : '';
                entry.isDifficult = isDifficult;
                entry.isAssumed = isAssumed;
            }
        }
    }

    function handlePresentTenseForms(inflectionId: number, jsonForms: Array<any>)
    {
        presentTenseTable[inflectionId] = getPresentTenseTableTemplate();
        for (const [,form] of jsonForms.entries()) {
            let formSubParadigm: string = form['subParadigm'] || '';
            if (formSubParadigm !== 'PresentTense') continue;

//            let formPerson: string = presentTenseToPerson.get(form['person']) || '';
//            let formNumber: string = numberToDisplay.get(form['number']) || '';
            let isIrregular: boolean = form['isIrregular'] !== undefined && form['isIrregular'];
            let isDifficult: boolean = form['isDifficult'] !== undefined && form['isDifficult'];
            let isAssumed: boolean = form['status'] !== undefined && form['status'] === 'Assumed';

//            if (formPerson !== '' && (formNumber === 'ед.' || formNumber === 'мн.')) {
                const findCell = presentTenseTable[inflectionId].flat().find(item => item.gramHash === form['gramHash']);
                if (findCell) {
                    findCell.form = form['wordForm'];
                    if (isIrregular) {
                        findCell.isIrregular = triangle;
                    }
                    if (isDifficult) {
                        findCell.isDifficult = true;
                    }
                    if (isAssumed) {
                        findCell.isAssumed = true;
//                        findCell.form = supQuestionMark + form['wordForm'];
//                        console.log('*** Assumed form', findCell.form);
                    }
                } else {
                    console.log('*** Present tense form not found');
                }
//            }
        }
    }

    function handlePastTenseForms(inflectionId: number, jsonForms: Array<any>)
    {
        pastTenseTable[inflectionId] = getPastTenseTableTemplate();
        for (const [,form] of jsonForms.entries()) {
            if (form['subParadigm'] !== 'PastTense') continue;
            let isIrregular: boolean = form['isIrregular'] !== undefined && form['isIrregular'];
            let isDifficult: boolean = form['isDifficult'] !== undefined && form['isDifficult'];
            let isAssumed: boolean = form['status'] === 'Assumed';
            const findCell = pastTenseTable[inflectionId].flat().find(item => item.gramHash === form['gramHash']);

            if (findCell) {
                findCell.form = form['wordForm'];
                if (isIrregular) {
                    findCell.isIrregular = triangle;
                }
                if (isDifficult) {
                    findCell.isDifficult = true;
                }
                if (isAssumed) {
                    findCell.isAssumed = true;
                }
            } else {
                console.log('*** Past tense form not found');
            }
        }
    }

    function handleImperativeForms(inflectionId: number, jsonForms: Array<any>)
    {
        imperativeTable[inflectionId] = getImperativeTableTemplate();
        for (const [,form] of jsonForms.entries()) {
            if (form['subParadigm'] !== 'Imperative') continue;
            let formNumber: string = numberToDisplay.get(form['number']) || '';
            let isIrregular: boolean = form['isIrregular'] !== undefined && form['isIrregular'];
            let isDifficult: boolean = form['isDifficult'] !== undefined && form['isDifficult'];
            let isAssumed: boolean = form['status'] === 'Assumed';
            let findCell = undefined;
            findCell = imperativeTable[inflectionId].flat().find(item => item.number === formNumber);
            if (findCell) {
                findCell.form = form['wordForm'];
                if (isIrregular) {
                    findCell.isIrregular = triangle;
                }
                if (isDifficult) {
                    findCell.isDifficult = true;
                }
                if (isAssumed) {
                    findCell.isAssumed = true;
                }
            } else {
                console.log('*** Imperative form not found');
            }
        }
    }

    function handlePartBaseForm(inflectionId: number, subParadigm:string, jsonForms: Array<any>)
    {
//        console.log(jsonForms);
        let partBase = getBaseParticiplesTableTemplate(subParadigm);
        for (const [,form] of jsonForms.entries()) {
            let isIrregular: boolean = form['isIrregular'] !== undefined && form['isIrregular'];
            let isDifficult: boolean = form['isDifficult'] !== undefined && form['isDifficult'];
            let isAssumed: boolean = form['status'] === 'Assumed';
            if (subParadigm === form['subParadigm']
                && form['gramHash'] === partBase['gramHash']) {
                if (partBase) {
                    partBase.form = form['wordForm'];
                    partBase.isIrregular = isIrregular ? triangle : '';
                    }
                    if (isDifficult) {
                        partBase.isDifficult = true;
                    }
                    if (isAssumed) {
                        partBase.isAssumed = true;
                    }
            }
        }

        if (!partBase.form) {
            console.log('*** Base form not found');
            return;
        }

        switch (subParadigm) {
            case 'PartPresAct':
                partPresActBase[inflectionId] = partBase;
                break;
            case 'PartPresPassLong':
                partPresPassBase[inflectionId] = partBase;
                break;
            case 'PartPastAct':
                partPastActBase[inflectionId] = partBase;
                break;
            case 'PartPastPassLong':
                partPastPassBase[inflectionId] = partBase;
                break;
            default:
                console.log('*** Unknown subParadigm: ', subParadigm);
        }
//        console.log ('============================================== Base form: ', partBase);
    }

    function handleAdverbials(inflectionId: number, subParadigm:string, jsonForms: Array<any>)
    {
//        console.log(jsonForms);
        let adverbial = getBaseParticiplesTableTemplate(subParadigm);
        for (const [,form] of jsonForms.entries()) {
            let isIrregular: boolean = form['isIrregular'] !== undefined && form['isIrregular'];
            let isDifficult: boolean = form['isDifficult'] !== undefined && form['isDifficult'];
            let isAssumed: boolean = form['status'] === 'Assumed';
            if (subParadigm === form['subParadigm']) {
                adverbial.form = form['wordForm'];
                adverbial.isIrregular = isIrregular ? triangle : '';
                if (isDifficult) {
                    adverbial.isDifficult = true;
                }
                if (isAssumed) {
                    adverbial.isAssumed = true;
//                        findCell.form = supQuestionMark + form['wordForm'];
//                        console.log('*** Assumed form', findCell.form);
                }
            }
        }

        if (!adverbial.form) {
            console.log('*** Adverbial not found');
            return;
        }

        if (subParadigm === 'AdverbialPresent') {
            adverbialPresent[inflectionId] = adverbial;
        }
        else if (subParadigm === 'AdverbialPast') {
            adverbialPast[inflectionId] = adverbial;
        }
        else {
            console.log('*** Unknown subParadigm: ', subParadigm);
        }
//        console.log ('============================================== Adverbial: ', adverbial);

    }       //  handleAdverbials()

    const getAdjLongFormClass = (item: IAdjLongTableEntry) => {
        if (!item.form) return "col-form col-missing-form";
        if (item.isDifficult) return "col-difficult-form";
        return "col-form";
    };

    const getAdjShortFormClass = (item: IAdjShortTableEntry) => {
        if (!item.form) return "col-form col-missing-form";
        if (item.isDifficult) return "col-difficult-form";
        return "col-form";
    };

    const getComparativeClass = (item: IComparativesEntry | undefined) => {
        if (!item) return;
        if (!item.form) return "col-form col-missing-form";
        if (!item || item.isDifficult) return "col-difficult-form";
        return "comparative-form";
    };

    const getPresentTenseClass = (item: { form: string, isDifficult: boolean } | undefined) => {
        if (!item) return;
        if (!item.form) return "col-form col-missing-form";
        if (!item || item.isDifficult) return "col-difficult-form";
        return "col-form";
    };

    const getPastTenseFormClass = (item: IAdjShortTableEntry) => {
        if (!item.form) return "col-form col-missing-form";
        if (item.isDifficult) return "col-difficult-form";
        return "col-form";
    };

    async function requestForms(inflectionId: number)
    {
        console.log('Requesting forms for inflection ID: ' + inflectionId);
        try {
            const resp = await fetchForms(inflectionId);
            let forms = resp['wordForms'];
            if (forms.length === 0) {
                console.log('No forms');
                return;
            }

            let lexeme = mapInflectionToLexeme.get(inflectionId);
            if (lexeme === undefined) {
                console.log('Lexeme not found for inflection ID: ' + inflectionId);
                return;
            }

            if (lexeme['partOfSpeech'] === 'Noun'
                || lexeme['partOfSpeech'] === 'Pronoun') {
                handleNounForms(inflectionId, forms);
            }
            else if (lexeme['partOfSpeech'] === 'Numeral') {
                if(forms[0]['subParadigm'] === 'Numeral2To4') {
                    lexeme.isTwoGenderNumeral = true;
                    handleTwoGenderNumerals(inflectionId, forms);
                }
                else {
                    lexeme.isTwoGenderNumeral = false;
                    handleNumerals(inflectionId, forms);
                }
            }
            else if (lexeme['partOfSpeech'] === 'LastName') {
                handleLastNameForms(inflectionId, forms);
            }
            else if (lexeme['partOfSpeech'] === 'Adj' ||
                lexeme['partOfSpeech'] === 'PronounAdj' ||
                lexeme['partOfSpeech'] === 'NumeralAdj'){
                if (lexeme['inflectionSymbol'] !== 'п') {
                    let subParadigm = '';
//                    if (lexeme['partOfSpeech'] === 'PronounAdj' || lexeme['partOfSpeech'] === 'NumeralAdj')
//                    {
                        subParadigm = 'PronounAdj';
//                    }
                    handleLongForms(inflectionId, subParadigm, forms);
                }
                else {
                    handleLongForms(inflectionId, 'LongAdj', forms);
                    handleShortForms(inflectionId, 'ShortAdj', forms);
                    handleComparatives(inflectionId, forms);
                }
           }
           else if (lexeme['partOfSpeech'] === 'Verb') {
               handlePresentTenseForms(inflectionId, forms);
               handlePastTenseForms(inflectionId, forms);
               handleImperativeForms(inflectionId, forms);
               handlePartBaseForm(inflectionId, 'PartPresAct', forms);
               handleLongForms(inflectionId, 'PartPresAct', forms);
               handleAdverbials(inflectionId, 'AdverbialPresent', forms);
               handlePartBaseForm(inflectionId, 'PartPresPassLong', forms);
               handleLongForms(inflectionId, 'PartPresPassLong', forms);
               handleShortForms(inflectionId, 'PartPresPassShort', forms);
               handlePartBaseForm(inflectionId, 'PartPastAct', forms);
               handleLongForms(inflectionId, 'PartPastAct', forms);
               handlePartBaseForm(inflectionId, 'PartPastPassLong', forms);
               handleLongForms(inflectionId, 'PartPastPassLong', forms);
               handleShortForms(inflectionId, 'PartPastPassShort', forms);
               handleAdverbials(inflectionId, 'AdverbialPast', forms);
           }
           else {
                console.log('*** ', lexeme['partOfSpeech'], 'is not supported yet');
           }
        }
        catch (err: any) {
            console.log('Error: ' + err.message);
            return;
        } finally {
//            let isLoading: boolean = false;
        }
    }

    async function handleLexemeData() {
        for (let i:number = 0; i < lexemeDescr.length; i++)
        {
            let lexemeData = lexemeDescr[i];
            let lexeme: ILexeme = {
                seqNum: i + 1,
                lexemeId: lexemeData['lexemeId'],
                sourceForm: lexemeData['sourceForm'],
                homonyms: [],
                headwordComment: lexemeData['headwordComment'],
                headwordVariant: lexemeData['headwordVariant'],
                headwordVariantComment: lexemeData['headwordVariantComment'],
                lexComment: lexemeData['lexComment'],
                lexTrailingComment: lexemeData['lexTrailingComment'],
                mainSymbol: lexemeData['mainSymbol'],
                inflectionSymbol: lexemeData['inflectionSymbol'],
                isPluralOf: lexemeData['isPluralOf'],
                pluralOf: lexemeData['pluralOf'],
                partOfSpeech: lexemeData['partOfSpeech'],
                isTransitive: lexemeData['isTransitive'],
                section: lexemeData['section'],
                restrictedContexts: lexemeData['restrictedContexts'],
                contexts: lexemeData['contexts'],
                spryazhSmRef: lexemeData['spryazhSmRef'],
                inflections: [],
                isTwoGenderNumeral: undefined
            };

            if (lexemeData.homonyms) {
                lexeme.homonyms = Object.values(lexemeData.homonyms);
            }

            if (lexemeData.inflections) {
                let inflectionsData = lexemeData.inflections;
                for (let j: number = 0; j < inflectionsData.length; j++) {
                    let inflectionData = inflectionsData[j];
                    let inflection: IInflection = {
                        seqNum: i + j + 1,
                        inflectionId: inflectionData['inflectionId'],
                        inflectionIndex: inflectionData['inflectionIndex'],
                        accentType1: inflectionData['accentType1'],
                        accentType2: inflectionData['accentType2'],
                        aspectPair: inflectionData['aspectPair'],
                        altAspectPair: inflectionData['altAspectPair'],
                        commonDeviations: inflectionData['commonDeviations'],
                        fleetingVowel: inflectionData['fleetingVowel']
                    };
                    lexeme.inflections.push(inflection);
                }
            }
            lexemes.push(lexeme);
            let reactiveLexeme = lexemes[lexemes.length - 1];   // svelte just created a new reactive object

            // Populate the map using the reactive reference, AFTER pushing
            for (const inflection of reactiveLexeme.inflections) {
                mapInflectionToLexeme.set(inflection.inflectionId, reactiveLexeme);
            }
        }

        for(let lexeme of lexemes) {
//            console.log('Lexeme ID: ', lexeme.lexemeId);
            await Promise.all(
                lexeme.inflections.map(inflection => requestForms(inflection.inflectionId))
            );
        }
    }

    $effect(() => {
        if (searchRequest?.query && !searchRequest.ignore) {
            inputValue = searchRequest.query;
            handleClick();
        }
        return () => {
            inputValue = '';
            searchRequest.query = '';
            searchRequest.ignore = true;
        }
    });

    async function handleClick() {
        try {
            lexemeDescr = await fetchLexemes(inputValue);
            if (lexemeDescr.length === 0) {
//                alert('Input not recognized.');
                modalTitle = 'Слово не найдено';
                modalText = `Слово с исходной формой <b>${inputValue}</b> отсутствует в базе данных.`;
                showModal = true;
                console.log('No lexeme data');
                return;
            }
        }
        catch (err: any) {
//            error: string = err.message;
            console.log('Error: ' + err.message);
            return;
        } finally {
//            isLoading = false;
        }

        lexemes.length = 0;
        handleLexemeData();
    }

    const presActToggleExpand = () => {
        showLongPresAct = !showLongPresAct;
    }
    const presPassToggleExpand = () => {
        expandPresPass = !expandPresPass;
    }
    const pastActToggleExpand = () => {
        showLongPastAct = !showLongPastAct;
    }
    const pastPassToggleExpand = () => {
        showLongPastPass = !showLongPastPass;
    }

    let { isOpen = $bindable(false), children } = $props();
    let dialogRef: HTMLDialogElement | undefined = $state();

    // Automatically call native dialog methods when the isOpen state changes
    $effect(() => {
        if (!dialogRef) return;
        if (isOpen) {
            dialogRef.showModal();
        } else {
            dialogRef.close();
        }
    });

</script>

<!------------------------------------------------------------------------------------------------------------------->
<!------------------------------------------------------------------------------------------------------------------->
<!------------------------------------------------------------------------------------------------------------------->

<!-- Pass state using the bind: syntax -->
<Modal bind:isOpen={showModal}>
    <h2>{modalTitle}</h2>
    <p>{@html modalText}</p>
</Modal>

{#snippet renderLongForms(inflection: IInflection, table: IAdjLongTable, showSubHeading: boolean)}
    {#if showSubHeading}
        <div class="section-subheading">Полные формы</div>
    {/if}
    <table class="paradigm-table wide-forms">
        <colgroup>
            <col class="col-adj-case" span="1"/>
            <col class="col-form" span="4"/>
        </colgroup>
        <thead class="paradigm-header">
        <tr>
            <th class="col-adj-case"></th>
            <th class="col-head">м</th>
            <th class="col-head">ж</th>
            <th class="col-head">с</th>
            <th class="col-head">мн.</th>
        </tr>
        </thead>
        <tbody>
        {#each table[inflection.inflectionId] as item}
            <tr>
                <td class="col-adj-case">{item[0].case}</td>
                <td class={getAdjLongFormClass(item[0])}>
                    {#if item[0].isAssumed}<sup>{largeAsterisk}</sup>{/if}
                    {item[0].form}
                    {item[0].isIrregular}
                </td>
                {#if item[1].case === 'В (одуш.)'}
                    <td class={getAdjLongFormClass(item[1])}  rowspan="2">
                        {#if item[1].isAssumed}<sup>{largeAsterisk}</sup>{/if}
                        {item[1].form}
                        {item[1].isIrregular}
                    </td>
                {:else if item[1].case !== 'В (неод.)'}
                    <td class={getAdjLongFormClass(item[1])}>
                        {#if item[1].isAssumed}<sup>{largeAsterisk}</sup>{/if}
                        {item[1].form}
                        {item[1].isIrregular}
                    </td>
                {/if}
                {#if item[2].case === 'В (одуш.)'}
                    <td class={getAdjLongFormClass(item[2])} rowspan="2">
                        {#if item[2].isAssumed}<sup>{largeAsterisk}</sup>{/if}
                        {item[2].form}
                        {item[2].isIrregular}
                    </td>
                {:else if item[2].case !== 'В (неод.)'}
                    <td class={getAdjLongFormClass(item[2])}>
                        {#if item[2].isAssumed}<sup>{largeAsterisk}</sup>{/if}
                        {item[2].form}
                        {item[2].isIrregular}
                    </td>
                {/if}
                <td class={getAdjLongFormClass(item[3])}>
                    {#if item[3].isAssumed}<sup>{largeAsterisk}</sup>{/if}
                    {item[3].form}
                    {item[3].isIrregular}
                </td>
            </tr>
        {/each}
        </tbody>
    </table>
{/snippet}

{#snippet renderShortForms(inflection: IInflection  , table: IAdjShortTable)}
    <div class="section-subheading">Краткие формы</div>
    <table class="paradigm-table wide-forms">
        <colgroup>
            <col class="col-form" span="4"/>
        </colgroup>
        <thead class="paradigm-header">
        <tr>
            <th class="col-head">м</th>
            <th class="col-head">ж</th>
            <th class="col-head">с</th>
            <th class="col-head">мн.</th>
        </tr>
        </thead>
        <tbody>
        {#each table[inflection.inflectionId] as item}
            <tr>
                <td class={getAdjShortFormClass(item[0])}>
                    {#if item[0].isAssumed}<sup>{largeAsterisk}</sup>{/if}
                    {item[0].form}
                    {item[0].isIrregular}
                </td>
                <td class={getAdjShortFormClass(item[1])}>
                    {#if item[1].isAssumed}<sup>{largeAsterisk}</sup>{/if}
                    {item[1].form}
                    {item[1].isIrregular}
                </td>
                <td class={getAdjShortFormClass(item[2])}>
                    {#if item[2].isAssumed}<sup>{largeAsterisk}</sup>{/if}
                    {item[2].form}
                    {item[2].isIrregular}
                </td>
                <td class={getAdjShortFormClass(item[3])}>
                    {#if item[3].isAssumed}<sup>{largeAsterisk}</sup>{/if}
                    {item[3].form}
                    {item[3].isIrregular}
                </td>
            </tr>
        {/each}
        </tbody>
    </table>
{/snippet}

{#snippet renderComparative(inflection: IInflection)}
    <div class="comparative-container">    <!-- make it a single line -->
        <div class="section-subheading-single-line">Сравн. степень:</div>
        {#if comparatives[inflection.inflectionId] && comparatives[inflection.inflectionId].form}
            <div class={getComparativeClass(comparatives[inflection.inflectionId])}>
                {#if comparatives[inflection.inflectionId].isAssumed}<sup>{largeAsterisk}</sup>{/if}
                {comparatives[inflection.inflectionId].form}
                {comparatives[inflection.inflectionId].isIrregular}
            </div>
        {/if}
    </div>
{/snippet}

<div class="prompt-container">
    <form class="word-entry" onsubmit={preventDefault(handleClick)}>
        <label>
            <input type="text"
                   bind:value={inputValue}
                   placeholder="Введите слово..." />
        </label>
    <button type="submit">{btnText}</button>
    </form>
</div>

{#each lexemes as lexProp (lexProp.seqNum)}
    <div class="display-container">
        <div class="lexeme-container">
            <div class="lex-row headword">
                <div class="lex-col-left">
                    {#if lexProp.homonyms.length > 0}
                        <sup class="homonym-index">{lexProp.homonyms.join('-')}</sup>
                    {/if}
                    {lexProp.sourceForm}
                    {#if lexProp.headwordComment}
                        <div class="headword-comment">{lexProp.headwordComment}</div>
                    {/if}
                    {#if lexProp.lexComment}
                        <span class="headword-comment">{lexProp.lexComment}</span>
                    {/if}
                    {#if lexProp.lexTrailingComment}
                        <span class="headword-comment">{lexProp.lexTrailingComment}</span>
                    {/if}
                </div>
            </div>
                <div class="lex-row">
                    <div class="lex-col-left">Lexeme ID:</div>
                    <div class="lex-col-right">{lexProp.lexemeId}</div>
                </div>
<!--
            <div class="lex-row">
                <div class="lex-col-left">Исходная форма:</div>
                <div class="lex-col-right">{lexProp.sourceForm}</div>
            </div>

            {#if lexProp.homonyms.length > 0}
                <div class="lex-row">
                    <div class="lex-col-left">Индекс омонима:</div>
                    <div class="lex-col-right">{lexProp.homonyms.join(', ')}</div>
                </div>
            {/if}

            {#if lexProp.headwordComment}
                <div class="lex-row">
                    <div class="lex-col-left">Помета (1):</div>
                    <div class="lex-col-right">{lexProp.headwordComment}</div>
                </div>
            {/if}
            {#if lexProp.headwordVariant}
                <div class="lex-row">
                    <div class="lex-col-left">Вариант:</div>
                    <div class="lex-col-right">{lexProp.headwordVariant}</div>
                </div>
            {/if}

            {#if lexProp.headwordVariantComment}
                <div class="lex-row">
                    <div class="lex-col-left">Помета (2):</div>
                    <div class="lex-col-right">{lexProp.headwordVariantComment}</div>
                    {lexProp.headwordVariantComment}
                </div>
            {/if}
            {#if lexProp.lexTrailingComment}
                <div class="lex-row">
                    <div class="lex-col-left">Помета (3):</div>
                    <div class="lex-col-right">{lexProp.lexTrailingComment}</div>
                    <div class="lex-col-left">{lexProp.lexTrailingComment}</div>
                </div>
            {/if}
-->
            {#if lexProp.spryazhSmRef}
                <div class="lex-row">
                    <div class="lex-col-left">Спрягается как:</div>
                    <div class="lex-col-right">{lexProp.spryazhSmRef}</div>
                </div>
            {/if}
<!--
            <div class="lex-row">
                <div class="lex-col-left">Часть речи:</div>
                <div class="lex-col-right">{lexProp.partOfSpeech}</div>
            </div>
-->
            <div class="lex-row">
                <div class="lex-col-left">Основной символ:</div>
                <div class="lex-col-right">{lexProp.mainSymbol}</div>
            </div>
            {#if lexProp.inflectionSymbol}
                <div class="lex-row">
                    <div class="lex-col-left">Словоизм. тип:</div>
                    <div class="lex-col-right">{lexProp.inflectionSymbol}</div>
                </div>
            {/if}
            {#if lexProp.isPluralOf}
                {#if lexProp.pluralOf}
                    <div class="lex-row">
                        <div class="lex-col-left">Мн. от:</div>
                        <div class="lex-col-right">{lexProp.pluralOf}</div>
                    </div>
                {/if}
            {/if}
            {#if lexProp.restrictedContexts}
                <div class="lex-row">
                    <div class="lex-col-left">Фразеологизмы:</div>
                    <div class="lex-col-right">{lexProp.restrictedContexts}</div>
                </div>
            {/if}
            {#if lexProp.contexts}
                <div class="lex-row">
                    <div class="lex-col-left">Огр. сочетаемость:</div>
                    <div class="lex-col-right">{lexProp.contexts}</div>
                </div>
            {/if}
            {#if lexProp.section}
                <div class="lex-row">
                    <div class="lex-col-left">Параграф:</div>
                    <div class="lex-col-right">{lexProp.section}</div>
                </div>
            {/if}
            {#each lexProp.inflections as inflection (inflection.seqNum)}
                <div class="inflection-container">
                    <div class="lex-row">
                        <div class="lex-col-left">Inflection ID:</div>
                        <div class="lex-col-right">{inflection.inflectionId}</div>
                    </div>
                    <div class="lex-row">
                        <div class="lex-col-left">Словоизм. индекс:</div>
                        <div class="lex-col-right">{Number(inflection.inflectionIndex) === 0 ? '-' : inflection.inflectionIndex}</div>
                    </div>
                    <div class="lex-row">
                        <div class="lex-col-left">Схема ударения:</div>
                        <div class="lex-col-right">{inflection.accentType1?.trim() || '-'}</div>
                    </div>
                    {#if inflection.aspectPair && inflection.aspectPair.length > 0}
                        {#each inflection.aspectPair as aspectPair, iAt (aspectPair+iAt)}
                            <div class="lex-row">
                                <div class="lex-col-left">Видовая пара:</div>
                                <div class="lex-col-right">{aspectPair}</div>
                            </div>
                        {/each}
                    {/if}
                    {#if inflection.fleetingVowel}
                        <div class="lex-row">
                            <div class="lex-col-left">Беглая гласная</div>
                        </div>
                    {/if}
                    {#if inflection.commonDeviations && inflection.commonDeviations.length > 0}
                            <div class="lex-row">
                                <div class="lex-col-left">Отклонения:</div>
                                <div class="lex-col-right">{inflection.commonDeviations}</div>
                            </div>
                    {/if}
                </div>
            {/each}
        </div>      <!-- lexeme-container  -->

        <div class="right-panel">
            {#each lexProp.inflections as inflection (inflection.seqNum)}
                <div class="inflection-paradigm">
                    <!--  NOUN               -->
                    {#if lexProp['partOfSpeech'] === 'Noun' || lexProp['partOfSpeech'] === 'Pronoun'}
                        <table class="paradigm-table">
                        <thead class="paradigm-header">
                            <tr>
                                <th class="col-noun-case"></th>
                                <th class="col-head">Ед.</th>
                                <th class="col-head">Мн.</th>
                            </tr>
                        </thead>
                        <tbody>
                            {#each nounTable[inflection.inflectionId] as itemPair}
                                {#if (itemPair[0].case === 'Р2' || itemPair[0].case === 'П2') && !itemPair[0].form && !itemPair[1].form}
                                    <!-- Skip empty Р2 and П2 rows -->
                                {:else}
                                    <tr>
                                        {#if lexProp['partOfSpeech'] === 'Noun' && itemPair[0].case === 'П2'}
                                            <td class="col-noun-case">{@html 'П<sub>2</sub>'}</td>
                                        {:else if lexProp['partOfSpeech'] === 'Noun' && itemPair[0].case === 'Р2'}
                                            <td class="col-noun-case">{@html 'Р<sub>2</sub>'}</td>
                                        {:else}
                                            <td class="col-noun-case">{itemPair[0].case}</td>
                                        {/if}
                                        <td class={getNounFormClass(itemPair[0])}>
                                            {#if itemPair[0].isAssumed}<sup>{largeAsterisk}</sup>{/if}
                                            {itemPair[0].form}
                                            {itemPair[0].isIrregular}
                                        </td>
                                        <td class={getNounFormClass(itemPair[1])}>
                                            {#if itemPair[1].isAssumed}<sup>{largeAsterisk}</sup>{/if}
                                            {itemPair[1].form}
                                            {itemPair[1].isIrregular}
                                        </td>
                                    </tr>
                                {/if}
                            {/each}
                        </tbody>
                        </table>
                    {/if}

                    <!-- NUMERAL -->
                    {#if lexProp['partOfSpeech'] === 'Numeral'}
                        {#if lexProp.isTwoGenderNumeral === true }
                            {@const twoGenderRows = twoGenderNumTable[inflection.inflectionId]}
                            {#if twoGenderRows}
                                <table class="paradigm-table">
                                    <thead class="paradigm-header">
                                    <tr>
                                        <th class="col-noun-case"></th>
                                        <th class="col-head">м, с</th>
                                        <th class="col-head">ж</th>
                                    </tr>
                                    </thead>
                                    <tbody>
                                        {#each twoGenderRows as itemPair}
                                            <tr>
                                                <td class="col-noun-case">{itemPair[0].case}</td>
                                                <td class={getNounFormClass(itemPair[0])}>
                                                    {#if itemPair[0].isAssumed}<sup>{largeAsterisk}</sup>{/if}
                                                    {itemPair[0].form}
                                                    {itemPair[0].isIrregular}
                                                </td>
                                                <td class={getNounFormClass(itemPair[1])}>
                                                    {#if itemPair[1].isAssumed}<sup>{largeAsterisk}</sup>{/if}
                                                    {itemPair[1].form}
                                                    {itemPair[1].isIrregular}
                                                </td>
                                            </tr>
                                        {/each}
                                    </tbody>
                                </table>
                            {/if}
                        {:else}
                            {@const rows = numTable[inflection.inflectionId]}
                            <table class="paradigm-table">
                                <thead class="paradigm-header">
                                <tr>
                                    <th class="col-noun-case"></th>
                                </tr>
                                </thead>
                                <tbody>
                                {#each rows as itemPair}
                                    <tr>
                                        <td class="col-noun-case">{itemPair[0].case}</td>
                                        {#if itemPair[0].case === 'В (одуш.)'}
                                            <!-- Check if inanimate form exists and is identical -->
                                            {@const inanimForm = rows.find(r => r[0].case === 'В (неод.)')}
                                            {#if inanimForm && itemPair[0].form && inanimForm[0].form === itemPair[0].form}
                                                <td class={getNounFormClass(itemPair[0])} rowspan="2">
                                                    {#if itemPair[0].isAssumed}<sup>{largeAsterisk}</sup>{/if}
                                                    {itemPair[0].form}
                                                    {itemPair[0].isIrregular}
                                                </td>
                                            {:else}
                                                <td class={getNounFormClass(itemPair[0])}>
                                                    {#if itemPair[0].isAssumed}<sup>{largeAsterisk}</sup>{/if}
                                                    {itemPair[0].form}
                                                    {itemPair[0].isIrregular}
                                                </td>
                                            {/if}
                                        {:else if itemPair[0].case === 'В (неод.)'}
                                            <!-- Skip cell only if it was merged with the row above -->
                                            {@const animForm = rows.find(r => r[0].case === 'В (одуш.)')}
                                            {#if !animForm || !animForm[0].form || animForm[0].form !== itemPair[0].form}
                                                <td class={getNounFormClass(itemPair[0])}>
                                                    {#if itemPair[0].isAssumed}<sup>{largeAsterisk}</sup>{/if}
                                                    {itemPair[0].form}
                                                    {itemPair[0].isIrregular}
                                                </td>
                                            {/if}
                                        {:else}
                                            <td class={getNounFormClass(itemPair[0])}>
                                                {#if itemPair[0].isAssumed}<sup>{largeAsterisk}</sup>{/if}
                                                {itemPair[0].form}
                                                {itemPair[0].isIrregular}
                                            </td>
                                        {/if}
                                    </tr>
                                {/each}
                                </tbody>
                            </table>
                        {/if}                {/if}

                    <!--  LAST NAME -->
                    {#if lexProp['partOfSpeech'] === 'LastName'}
                        <table class="paradigm-table">
                        <thead class="paradigm-header">
                            <tr>
                                <th class="col-noun-case"></th>
                                <th class="col-head">м. ед.</th>
                                <th class="col-head">ж. ед.</th>
                                <th class="col-head">мн.</th>
                            </tr>
                        </thead>
                        <tbody>
                        {#each lastNameTable[inflection.inflectionId] as item}
                            <tr>
                                <td class="col-noun-case">{item[0].case}</td>
                                <td class={getNounFormClass(item[0])}>
                                    {#if item[0].isAssumed}<sup>{largeAsterisk}</sup>{/if}
                                    {item[0].form}
                                    {item[0].isIrregular}
                                </td>
                                <td class={getNounFormClass(item[1])}>
                                    {#if item[1].isAssumed}<sup>{largeAsterisk}</sup>{/if}
                                    {item[1].form}
                                    {item[1].isIrregular}
                                </td>
                                <td class={getNounFormClass(item[2])}>
                                    {#if item[2].isAssumed}<sup>{largeAsterisk}</sup>{/if}
                                    {item[2].form}
                                    {item[2].isIrregular}
                                </td>
                            </tr>
                        {/each}
                        </tbody>
                        </table>
                    {/if}

                    <!--  ADJECTIVES          -->
                    {#if lexProp['partOfSpeech'] === 'Adj' && lexProp['inflectionSymbol'] === 'п'}
                        <!--  ADJ               -->
                        {@render renderLongForms(inflection, adjLongTable, true)}
                        {@render renderShortForms(inflection, adjShortTable)}
                        {@render renderComparative(inflection)}
                    {:else if lexProp['partOfSpeech'] === 'Adj' || lexProp['partOfSpeech'] === 'PronounAdj'
                        || lexProp['partOfSpeech'] === 'NumeralAdj' }
                        {@render renderLongForms(inflection, adjLongTable, false)}
                    {/if}

                    <!-- END ADJ -->

                    <!--  VERB -->
                    {#if lexProp['partOfSpeech'] === 'Verb'}
                        <div class="section-heading">Настоящее время</div>
                        <table class="paradigm-table">
                            <thead class="paradigm-header">
                            <tr>
                                <th class="col-present-tense-person"></th>
                                <th class="col-head">ед.</th>
                                <th class="col-head">мн.</th>
                            </tr>
                            </thead>
                            <tbody>
                            {#each presentTenseTable[inflection.inflectionId] as itemPair}
                                <tr>
                                    <td class="col-present-tense-person">{itemPair[0].person}</td>
                                    <td class={getPresentTenseClass(itemPair[0])}>
                                        {#if itemPair[0].isAssumed}<sup>{largeAsterisk}</sup>{/if}
                                        {itemPair[0].form}
                                        {itemPair[0].isIrregular}
                                    </td>
                                    <td class={getPresentTenseClass(itemPair[1])}>
                                        {#if itemPair[1].isAssumed}<sup>{largeAsterisk}</sup>{/if}
                                        {itemPair[1].form}
                                        {itemPair[1].isIrregular}
                                    </td>
                                </tr>
                            {/each}
                            </tbody>
                        </table>

                        <div class="section-heading">Прошедшее время</div>
                        <table class="paradigm-table wide-forms">
                            <colgroup>
                                <col class="col-form" span="4"/>
                            </colgroup>
                            <thead class="paradigm-header">
                            <tr>
                                <th class="col-head">м</th>
                                <th class="col-head">ж</th>
                                <th class="col-head">с</th>
                                <th class="col-head">мн.</th>
                            </tr>
                            </thead>
                            <tbody>
                            {#each pastTenseTable[inflection.inflectionId] as item}
                                <tr>
                                    <td class={getPastTenseFormClass(item[0])}>
                                        {#if item[0].isAssumed}<sup>{largeAsterisk}</sup>{/if}
                                        {item[0].form}
                                        {item[0].isIrregular}
                                    </td>
                                    <td class={getPastTenseFormClass(item[1])}>
                                        {#if item[1].isAssumed}<sup>{largeAsterisk}</sup>{/if}
                                        {item[1].form}
                                        {item[1].isIrregular}
                                    </td>
                                    <td class={getPastTenseFormClass(item[2])}>
                                        {#if item[2].isAssumed}<sup>{largeAsterisk}</sup>{/if}
                                        {item[2].form}
                                        {item[2].isIrregular}
                                    </td>
                                    <td class={getPastTenseFormClass(item[3])}>
                                        {#if item[3].isAssumed}<sup>{largeAsterisk}</sup>{/if}
                                        {item[3].form}
                                        {item[3].isIrregular}
                                    </td>
                                </tr>
                            {/each}
                            </tbody>
                        </table>        <!-- end past tense  -->

                        <div class="section-heading">Повелительное наклонение</div>
                        <table class="paradigm-table">
                            <thead class="paradigm-header">
                            <tr>
                                <th class="col-head">ед.</th>
                                <th class="col-head">мн.</th>
                            </tr>
                            </thead>
                            <tbody>
                            {#each imperativeTable[inflection.inflectionId] as itemPair}
                                <tr>
                                    <td class={getPresentTenseClass(itemPair[0])}>
                                        {#if itemPair[0].isAssumed}<sup>{largeAsterisk}</sup>{/if}
                                        {itemPair[0].form}
                                        {itemPair[0].isIrregular}
                                    </td>
                                    <td class={getPresentTenseClass(itemPair[1])}>
                                        {#if itemPair[1].isAssumed}<sup>{largeAsterisk}</sup>{/if}
                                        {itemPair[1].form}
                                        {itemPair[1].isIrregular}</td>
                                </tr>
                            {/each}
                            </tbody>
                        </table>        <!-- imperative -->

                        <div class="section-heading">Неличные формы</div>
                        {#if partPresActBase[inflection.inflectionId]}
                            <div class="participle-container">
                                <span class="section-subheading">Действ. прич. наст.:</span>
                                <span class="base-form">
                                    {#if partPresActBase[inflection.inflectionId].isAssumed}<sup>{largeAsterisk}</sup>{/if}
                                    {partPresActBase[inflection.inflectionId].form}
                                    {partPresActBase[inflection.inflectionId].isIrregular}
                                </span>
                                <button class="expand-btn"  onclick={() => presActToggleExpand()}>
                                    <span class="icon" class:rotated={showLongPresAct}>&gt;</span>
                                </button>
                                {#if showLongPresAct }
                                    <span class="slider" transition:slide>
                                            <span transition:slide={{duration: 300}} ></span>
                                            {@render renderLongForms(inflection, partPresActLongTable, false)}
                                    </span>
                                {/if}
                            </div>
                        {/if}
                        {#if adverbialPresent[inflection.inflectionId]}
                            <div class="adverbial-container">
                                <span class="section-subheading">Деепр. наст.:</span>
                                <span class="base-form">
                                    {#if adverbialPresent[inflection.inflectionId].isAssumed}<sup>{largeAsterisk}</sup>{/if}
                                    {adverbialPresent[inflection.inflectionId].form}
                                    {adverbialPresent[inflection.inflectionId].isIrregular}
                                </span>
                            </div>
                        {/if}
                        {#if partPresPassBase[inflection.inflectionId]}
                            <div class="participle-container">
                                <span class="section-subheading">Страд. прич. наст.:</span>
                                <span class="base-form">
                                    {#if partPresPassBase[inflection.inflectionId].isAssumed}<sup>{largeAsterisk}</sup>{/if}
                                    {partPresPassBase[inflection.inflectionId].form}
                                    {partPresPassBase[inflection.inflectionId].isIrregular}
                                </span>
                                <button class="expand-btn" onclick={() => presPassToggleExpand()}>
                                    <span class="icon" class:rotated={expandPresPass}>&gt;</span>
                                </button>
                                <span class="slider" transition:slide>
                                    {#if expandPresPass}
                                        {@render renderLongForms(inflection, partPresPassLongTable, false)}
                                        {@render renderShortForms(inflection, partPresPassShortTable)}
                                    {/if}
                                </span>
                            </div>
                        {/if}
                        {#if partPastActBase[inflection.inflectionId]}
                            <div class="participle-container">
                                <span class="section-subheading">Действ. прич. прош.:</span>
                                <span class="base-form">
                                    {#if partPastActBase[inflection.inflectionId].isAssumed}<sup>{largeAsterisk}</sup>{/if}
                                    {partPastActBase[inflection.inflectionId].form}
                                    {partPastActBase[inflection.inflectionId].isIrregular}
                                </span>
                                <button class="expand-btn" onclick={() => pastActToggleExpand() }>
                                    <span class="icon" class:rotated={showLongPastAct}>&gt;</span>
                                </button>
                                <span class="slider" transition:slide>
                                    {#if showLongPastAct }
                                        {@render renderLongForms(inflection, partPastActLongTable, false)}
                                    {/if}
                                </span>
                            </div>
                        {/if}
                        {#if adverbialPast[inflection.inflectionId]}
                            <div class="adverbial-container">
                                <span class="section-subheading">Деепр. прош.:</span>
                                 <span class="base-form">
                                    {#if adverbialPast[inflection.inflectionId].isAssumed}<sup>{largeAsterisk}</sup>{/if}
                                    {adverbialPast[inflection.inflectionId].form}
                                    {adverbialPast[inflection.inflectionId].isIrregular}
                                 </span>
                            </div>
                        {/if}
                        {#if partPastPassBase[inflection.inflectionId]}
                            <div class="participle-container">
                                <span class="section-subheading">Страд. прич. прош.:</span>
                                <span class="base-form">
                                    {#if partPastPassBase[inflection.inflectionId].isAssumed}<sup>{largeAsterisk}</sup>{/if}
                                    {partPastPassBase[inflection.inflectionId].form}
                                    {partPastPassBase[inflection.inflectionId].isIrregular}
                                </span>
                                <button class="expand-btn" onclick={() => pastPassToggleExpand() }>
                                    <span class="icon" class:rotated={showLongPastPass}>&gt;</span>
                                </button>
                                <span class="slider" transition:slide>
                                    {#if showLongPastPass }
                                        {@render renderLongForms(inflection, partPastPassLongTable, true)}
                                        {@render renderShortForms(inflection, partPastPassShortTable)}
                                    {/if}
                                </span>
                            </div>
                        {/if}
                    {/if}           <!-- verb  -->
                </div>
            {/each}
        </div>      <!-- right-panel  -->
    </div>      <!-- display-container  -->
{/each}

<style>
    .prompt-container {
        display: flex;
        flex-direction: row;
/*        border: 1px solid black;   */
        margin: 5px 0;
        margin-left: 15px;
        padding: 20px;
        max-width: 1100px;          /* same as .display-container */
        box-sizing: border-box;
        justify-content: center;
        border: #b3b3b3;
    }
    .word-entry {
        display: flex;
        flex-direction: row;
        justify-content: space-between;
        gap: 10px;
        /* left edge of .lex-col-right: lexeme column = (W - 70px gap) * 2.5/5.5,
           value column starts at 60% of it (1.5fr 1fr, minus 5px row padding) */
        margin-left: calc((100% - 70px) * 3 / 11 - 3px);
        width: auto;
        flex: 1;
    }
    .word-entry label {
        flex: 1;                    /* input stretches, button keeps its natural size */
    }
    .word-entry input[type="text"] {
        width: 100%;
        box-sizing: border-box;
    }

    .display-container {
        display: grid;
        align-items: flex-start;
        grid-template-columns: minmax(0, 2.5fr) minmax(0, 3.0fr);   /* let columns shrink below table content width */
        max-width: 1100px;
        box-sizing: border-box;   /* max-width includes border + padding */
        gap: 70px;
        top: 50px;
/*        border: 1px solid black;    */
/*        background-color: #FFFAF0;  */
        margin: 5px 0 20px 15px;   /* same left margin the card had; space below between lexemes */
        padding: 20px;
    }

    .lexeme-container {
        position: sticky;
        top: 170px;
    }

    .lex-row {
        display: grid;
        justify-content: space-between;
        padding: 3px 0;
        padding-left: 0px;
        padding-right: 5px;
        grid-template-columns: 1.5fr 1fr;
    }

    .lex-col-left {
        text-align: right;
        padding-right: 25px;
    }

    .inflection-container {
/*        display: flex;  */
/*        flex-direction: column;  */
        margin: 5px 0;
        padding: 5px;
        border: 1px solid lightgray;
        overflow-y: auto;
    }

    .headword {
        margin-bottom: 10px;
        font-size: large;
        font-weight: bold;
    }

    .homonym-index {
        font-weight: normal;
        margin-right: 1px;   /* tiny gap so the number doesn't touch the first letter */
    }

    .headword-comment {
        font-weight: normal;
        font-style: italic;
        font-size: smaller;
    }

    .right-panel {
        display:flex;
        flex-direction: column;
        flex: 5;
        padding: 0;
        margin: 0;
        margin-top: 2em;   /* drop the paradigm about a line below the headword */
        column-gap: 50px;
        min-width: 300px;
    }

    .inflection-paradigm  + .inflection-paradigm   {
        margin-top: 40px;
        padding-top: 20px;
/*        border-top: 1px solid lightgray;    drop this line if you want space only */
    }
    .section-heading {
        font-weight: normal;
        font-size: larger;
        text-align: left;
        color: gray;
        margin-top: 25px;
        margin-bottom: 5px;
        margin-left: 30px;   /* match .paradigm-table indent so heading is flush with the table border */
    }

    .paradigm-table {
        border-collapse: collapse;
        width: calc(100% - 30px);   /* leave room for margin-left */
        table-layout: fixed;
        margin-left: 30px;
    }

    .section-subheading, .section-subheading-single-line {
        display: inline-block;
        width: 160px;
        font-weight: normal;
        font-size: medium;
        color: grey;
        padding-top: 15px;
        padding-right: 15px;
        text-align: right;
    }

    .section-subheading-single-line {
        padding-top: 0px;
    }

    .paradigm-tables-row {
        display: flex;
        gap: 1.5em;
    }

    .paradigm-subtable {
        border-collapse: collapse;
    }

    .base-form {
        display: inline-block;
        width: 150px;
    }

    .col-present-tense-person, .col-noun-case {
        width: 100px;
/*        background-color: #f3f4f6;    */
        color: gray;
        text-align: center;
        border: 1px solid #e5e7eb;
    }

    .col-adj-case {
        width: 100px;
/*        background-color: #f3f4f6;    */
        color: gray;
        text-align: center;
        border: 1px solid #e5e7eb;
    }

    .col-head {
        color: gray;
        text-align: center;
        font-weight: normal;
        border: 1px solid #e5e7eb;
        padding-left: 10px;
        padding-right: 10px;
        color: gray;
    }

    .paradigm-header {
        border-collapse: collapse;
        width: 175px;
        padding-left: 25px;
        padding-right: 25px;
        color: gray;
        text-align: center;
        font-weight: normal;
/*        border: none;    */
    }

    .col-form {
        border: 1px solid #e5e7eb;
        padding-left: 10px;
        padding-right: 10px;
        border: 1px solid #e5e7eb;
    }

    .comparative-container {
        display: flex;       /* Aligns children in a horizontal row */
        padding-top: 15px;
    }

    .comparative-form {
        padding-left: 25px;
        padding-right: 25px;
/*        border: 1px solid #e5e7eb;    */
        border-collapse: collapse;
        text-align: left;
    }

    .comparative-difficult-form {
        width: 250px;
        padding-left: 10px;
        padding-right: 25px;
        padding-top: 2px;
        padding-bottom: 1px;
        font-style: italic;
        color:gray;
        border-collapse: collapse;
    }

    .col-difficult-form {
        width: 250px;
        padding-left: 10px;
        padding-right: 25px;
        padding-top: 2px;
        padding-bottom: 1px;
        font-style: italic;
        color:gray;
        border: 1px solid #e5e7eb;
    }

    .col-difficult-form-no-border {
        width: 250px;
        padding-left: 10px;
        padding-right: 25px;
        padding-top: 2px;
        padding-bottom: 5px;
        font-style: italic;
        color:gray;
    }

    .col-missing-form {
        background-color: #f5f5f5;   /* light gray hatch/fill */
        color: #b3b3b3;
        text-align: center;
    }
    .col-missing-form::after { content: '—'; }

    .expand-btn {
        padding-top: 0;
        margin-top: 0;
        background: none;
        height: 0;
/*        text-align: left;  */
/*        background: none;  */
/*        border: none;  */
/*        padding: 1rem;   */
        cursor: pointer;
/*        justify-content: space-between;   */
    }

    .paradigm-table.wide-forms {
        table-layout: auto;         /* columns size to the longest form; text can no longer overlap */
    }
    .paradigm-table.wide-forms .col-adj-case {
        width: 60px;                /* case labels are short, so give the space to the forms */
    }
    .paradigm-table.wide-forms .col-form,
    .paradigm-table.wide-forms .col-difficult-form {
        padding-left: 8px;
        padding-right: 8px;
        width: auto;                /* .col-difficult-form sets width: 250px, so reset it */
    }

    .participle-container .paradigm-table {
        table-layout: auto;   /* size columns to the longest form instead of splitting width equally */
        width: auto;
    }

    .adverbial-container {
        margin-left: 30px;
    }

    .icon {
        display: flex;
        color: black;
        transition: rotate 0.2s;
    }

    .rotated {
        rotate: 90deg;
    }
/* ----------------------------------------------------------------------*/

/*     .accordion {
         margin-bottom: 0;
     }
*/
    .slider {
        height: 10px;
/*        border: 1px solid #eee;    */
/*        padding: 4px 20px;         */
    }
/* ----------------------------------------------------------------------*/

</style>

