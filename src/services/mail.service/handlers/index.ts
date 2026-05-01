import {
  mail_constant_keys
} from "../constants/templateKeys.js";

import {
  buildInterviewInvitationMail
} from "./interviewInvitation.handler.js";

import {
  buildCandidateSelectedMail
} from "./candidateSelected.handler.js";

import {
  buildCandidateRejectedMail
} from "./candidateRejected.handler.js";

import {
  buildNextRoundMail
} from "./nextRound.handler.js";

import {
  buildOfferLetterMail
} from "./offerLetter.handler.js";

import {
  buildJoiningInstructionsMail
} from "./joiningInstructions.handler.js";

import {
  buildGeneralNotificationMail
} from "./generalNotification.handler.js";



type Props = {
  template_key: string;
  interview_id?: number;
  payload?: any;
};



export const buildMailByTemplate =
async ({
  template_key,
  interview_id,
  payload,
}: Props) => {

  switch (template_key) {

    case mail_constant_keys.INTERVIEW_INVITATION:

      return await
      buildInterviewInvitationMail({
        interview_id,
        payload,
      });



    case mail_constant_keys.CANDIDATE_SELECTED:

      return await
      buildCandidateSelectedMail({
        interview_id,
        payload,
      });



    case mail_constant_keys.CANDIDATE_REJECTION:

      return await
      buildCandidateRejectedMail({
        interview_id,
        payload,
      });



    case mail_constant_keys.NEXT_ROUND_INVITATION:

      return await
      buildNextRoundMail({
        interview_id,
        payload,
      });



    case mail_constant_keys.OFFER_LETTER:

      return await
      buildOfferLetterMail({
        payload,
      });



    case mail_constant_keys.JOINING_INSTRUCTIONS:

      return await
      buildJoiningInstructionsMail({
        payload,
      });



    case mail_constant_keys
      .GENERAL_EMPLOYEE_NOTIFICATION:

      return await
      buildGeneralNotificationMail({
        payload,
      });



    default:
      throw new Error(
        "Invalid template key"
      );
  }
};