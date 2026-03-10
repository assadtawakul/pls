
-- Onboarding: weight 8
UPDATE pmo_pm_questions SET default_weight = 8 WHERE id IN (
  '6ce6f37f-c9ac-45b3-9d3f-0f5b19309e56',
  '8f12c155-a418-48aa-968e-83c40fc36fbe',
  '1552a3e8-25b5-434d-84da-8a89e4b26df7',
  '982d6d06-d77c-433b-88b0-a8053df96632',
  '7ef6fcc8-f3ce-4156-90e9-d58b222bdf3c',
  '0e86e0bb-7352-4d2f-a843-c4a76e8e7c51',
  'f66f5ba6-0dd0-4f82-a86a-340ef4a5598e'
);
-- Onboarding: weight 6
UPDATE pmo_pm_questions SET default_weight = 6 WHERE id IN (
  '39d8d13b-2c85-42d6-9b82-5857ce42b225',
  '73d637cd-0bef-4c6c-8497-c17b6134e118',
  'cc44f4d9-96b4-4384-bf3a-5d8d256940d8',
  '41efe559-5830-4370-9bce-237e3d620225',
  'ca669985-c492-48bf-8847-2c0848896cfa',
  '4fd6312c-9dc8-451d-b490-581988e1acea'
);
-- Onboarding: weight 4
UPDATE pmo_pm_questions SET default_weight = 4 WHERE id IN (
  'e885251a-9ea5-47a5-ba07-42b898ba8a62',
  '5e4c69d6-f553-46d2-903e-5fa5a87a7dd2'
);
-- Execution: weight 8
UPDATE pmo_pm_questions SET default_weight = 8 WHERE id IN (
  '04d2af33-baf2-4c1a-a402-95accaf9e427',
  'c60abd10-70fa-4e79-958b-37f45afff536',
  'dc8a3538-4a1c-4ae2-bc7e-e6a42a3e953d',
  '7e9ea008-4cc0-4a32-af5b-9dd9c33c10cc',
  '0bf062a6-7192-44a4-9f97-27bbf61f248f'
);
-- Execution: weight 6
UPDATE pmo_pm_questions SET default_weight = 6 WHERE id IN (
  'd2291311-56de-4cc3-af9d-5f30b9172757',
  'f39df56b-82b1-4b7a-892e-ac15297be9c0',
  '21779423-ad26-4576-92f8-be3084e170dc',
  'be9db9bc-8ea7-4734-ab24-a6a3195d9eb9',
  'cdd38b5b-31f2-46f2-92c4-76b521145211',
  '7160cf63-c41d-4647-a0c5-793d2390a623',
  '54853d28-4337-42e1-ab8d-bae85ae8d96f',
  '902d24ac-d65a-4fc5-89a9-a3ebfd1c5d7f',
  'b3fc6bca-1bb6-436c-8fdc-c14ee2ea2f13',
  '80bb0660-b077-4c52-9907-cb57daeb0f67'
);
-- Closure: all weight 10
UPDATE pmo_pm_questions SET default_weight = 10 WHERE milestone_id = 'ee118664-a57f-4fe8-860c-95501c51a1c7';
-- Quality: all weight 17
UPDATE pmo_pm_questions SET default_weight = 17 WHERE milestone_id = 'aedb2f88-1c48-43f0-89c7-6d227ee2bb97';
-- Billing: all weight 20
UPDATE pmo_pm_questions SET default_weight = 20 WHERE milestone_id = 'c73aca47-5674-423e-bf81-5e76fe30ec43';
-- Resource Management: all weight 10
UPDATE pmo_pm_questions SET default_weight = 10 WHERE milestone_id = '41607e44-2c21-4e77-8ec6-71be05b13c3e';
-- Tool Usage: PM tool (order 1) = 10
UPDATE pmo_pm_questions SET default_weight = 10 WHERE id = '01f65ddb-7655-4ad2-9976-5f97a1a9f35a';
-- Tool Usage: rest = 15
UPDATE pmo_pm_questions SET default_weight = 15 WHERE id IN (
  '4bd59cf5-6c8a-48a6-83ee-ef7495182124',
  '418964a2-b171-4232-8a9b-09789c09fac4',
  '537d513d-bc92-4b86-a1d7-5d418f3b4e76',
  '33e625b1-3824-464a-afbd-adadd5ad317f',
  '25709a0b-cf40-42ce-b544-e5c7c98eb2b0',
  '69eb9ec2-e476-4db4-8218-c9569e773969'
);
-- Project Shifting: weight 9
UPDATE pmo_pm_questions SET default_weight = 9 WHERE id IN (
  '2dbbfba1-03fa-4a0c-9f09-a6fb62800233',
  'e5079d96-842d-478b-bc10-c7201815129f',
  '0f859fa0-5652-445e-882d-1d85243f873b',
  'e32f6f6f-4d54-4da9-af22-d882c470afda'
);
-- Project Shifting: weight 8
UPDATE pmo_pm_questions SET default_weight = 8 WHERE id IN (
  'e84ee853-afdb-478a-9647-e389caaf1033',
  '295868e4-34d0-4d4b-b11d-05f9a4fa18cd',
  '5952510a-0702-4798-9e8e-05a67337f624',
  'a041b626-4824-4e0f-b4d6-7352b430ba9a',
  '566c8d34-0e3d-4da6-94ad-961293151866',
  'fbe3c6c3-2bdc-4bda-903e-e1f1496d4a9f',
  '03fce9e0-5046-4f88-9ca1-a710e2841bdd',
  '7b8fb72c-ecb3-40ad-82f6-fb9610540555'
);
