export const needsConfirmation = confidence => !Number.isFinite(confidence) || confidence < 0.6
export const unclearPhoto = confidence => confidence < 55
