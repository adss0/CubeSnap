export const PRACTISE = 'practise'

/** The address part for practising one case, or every chosen one. */
export const practiseParam = (id?: string) => (id ? `${PRACTISE}-${id}` : PRACTISE)
