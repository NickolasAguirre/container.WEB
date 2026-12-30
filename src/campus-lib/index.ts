// Barrel de `@container/campus`. Solo se comparte (Native Federation) lo que sale de aquí: es la superficie del contrato.
export { CampusContext } from './campus-context';
export { CAMPUS_CONTRACT_VERSION, readOnlyReasonFor } from './campus.models';
export type { CampusInfo, CampusStatus } from './campus.models';
export { StandaloneCampusContext, provideStandaloneCampus } from './standalone-campus-context';
